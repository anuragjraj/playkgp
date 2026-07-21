import express from "express";
import cors from "cors";
import nodemailer from "nodemailer";
import pg from "pg";
import dotenv from "dotenv";
import crypto from "node:crypto";

dotenv.config();

const { Pool } = pg;
const app = express();
app.use(cors()); // MVP: allows all origins. Lock this down later if you want.
app.use(express.json());

// ----- The sports we support (keep in sync with the frontend) -----
const SPORTS = [
  "Badminton",
  "Football",
  "Cricket",
  "Volleyball",
  "Basketball",
  "Table Tennis",
];

// Keep group sizes sane.
const clampCompanions = (n) => {
  const v = parseInt(n, 10);
  if (isNaN(v) || v < 0) return 0;
  return Math.min(v, 50);
};

// ----- Database -----
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Managed Postgres (Neon/Render/Supabase) needs SSL. Local dev usually doesn't.
  ssl: process.env.DATABASE_URL?.includes("localhost")
    ? false
    : { rejectUnauthorized: false },
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS subscribers (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      sports TEXT[] NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS games (
      id SERIAL PRIMARY KEY,
      host_name TEXT NOT NULL,
      host_hall TEXT NOT NULL,
      host_year TEXT NOT NULL,
      sport TEXT NOT NULL,
      hall TEXT NOT NULL,
      players_needed INTEGER NOT NULL,
      game_date DATE NOT NULL,
      game_time TEXT NOT NULL,
      notes TEXT,
      created_at TIMESTAMPTZ DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS players (
      id SERIAL PRIMARY KEY,
      game_id INTEGER REFERENCES games(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      hall TEXT NOT NULL,
      year TEXT NOT NULL,
      email TEXT,
      created_at TIMESTAMPTZ DEFAULT now()
    );
  `);

  // Migrations for existing databases: add the new columns if they aren't there.
  await pool.query(`
    ALTER TABLE games   ADD COLUMN IF NOT EXISTS host_companions INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE games   ADD COLUMN IF NOT EXISTS token TEXT;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS companions INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE players ADD COLUMN IF NOT EXISTS token TEXT;
  `);

  console.log("Database ready.");
}

// ----- Email -----
// Uses a Gmail account + an "App Password" (see README). If the env vars
// aren't set, the app still runs, it just skips sending mail.
let transporter = null;
if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

const SITE_URL = process.env.SITE_URL || "https://www.iitkgpsportshosting.com";

async function notifySubscribers(game) {
  if (!transporter) {
    console.log("Email not configured, skipping notifications.");
    return;
  }
  // Everyone who asked to hear about this sport.
  const { rows } = await pool.query(
    "SELECT email FROM subscribers WHERE $1 = ANY(sports)",
    [game.sport]
  );
  if (rows.length === 0) return;

  const prettyDate = new Date(game.game_date).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const hostLine = game.host_companions > 0
    ? `<strong>${game.host_name}</strong> (${game.host_hall}, ${game.host_year}) is hosting, with ${game.host_companions} more coming along.`
    : `<strong>${game.host_name}</strong> (${game.host_hall}, ${game.host_year}) is hosting a game.`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e5e5e5;border-radius:12px;overflow:hidden">
      <div style="background:#0b3d2e;color:#fff;padding:20px 24px">
        <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;opacity:.8">PlayKGP</div>
        <div style="font-size:22px;font-weight:bold;margin-top:4px">New ${game.sport} game!</div>
      </div>
      <div style="padding:24px;color:#222;font-size:15px;line-height:1.6">
        <p style="margin-top:0">${hostLine}</p>
        <table style="width:100%;border-collapse:collapse">
          <tr><td style="padding:6px 0;color:#666">Sport</td><td style="padding:6px 0;text-align:right"><strong>${game.sport}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#666">Ground</td><td style="padding:6px 0;text-align:right"><strong>${game.hall}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#666">When</td><td style="padding:6px 0;text-align:right"><strong>${prettyDate}, ${game.game_time}</strong></td></tr>
          <tr><td style="padding:6px 0;color:#666">Players needed</td><td style="padding:6px 0;text-align:right"><strong>${game.players_needed}</strong></td></tr>
        </table>
        ${game.notes ? `<p style="background:#f5f5f5;padding:12px;border-radius:8px">${game.notes}</p>` : ""}
        <a href="${SITE_URL}" style="display:inline-block;margin-top:12px;background:#f97316;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold">Join the game</a>
      </div>
      <div style="padding:14px 24px;background:#fafafa;color:#999;font-size:12px">
        You get these because you subscribed to ${game.sport} on PlayKGP.
      </div>
    </div>`;

  const emails = rows.map((r) => r.email);
  try {
    await transporter.sendMail({
      from: `"PlayKGP" <${process.env.GMAIL_USER}>`,
      bcc: emails, // BCC so people don't see each other's addresses
      subject: `New ${game.sport} game at ${game.hall} — PlayKGP`,
      html,
    });
    console.log(`Notified ${emails.length} subscriber(s) about ${game.sport}.`);
  } catch (err) {
    console.error("Failed to send notification email:", err.message);
  }
}

// Add a sport to someone's subscription, merging with what they already have.
async function addSubscription(email, sports) {
  const clean = sports.filter((s) => SPORTS.includes(s));
  if (clean.length === 0) return;
  await pool.query(
    `INSERT INTO subscribers (email, sports) VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE
     SET sports = (
       SELECT ARRAY(SELECT DISTINCT unnest(subscribers.sports || EXCLUDED.sports))
     )`,
    [email.toLowerCase().trim(), clean]
  );
}

// ----- Routes -----
app.get("/", (_req, res) => res.json({ ok: true, service: "PlayKGP API" }));

// Subscribe to notifications for chosen sports
app.post("/api/subscribe", async (req, res) => {
  try {
    const { email, sports } = req.body;
    if (!email || !/^\S+@\S+\.\S+$/.test(email))
      return res.status(400).json({ error: "Please enter a valid email." });
    if (!Array.isArray(sports) || sports.length === 0)
      return res.status(400).json({ error: "Pick at least one sport." });
    await addSubscription(email, sports);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong. Try again." });
  }
});

// Host a new game
app.post("/api/games", async (req, res) => {
  try {
    const {
      hostName,
      hostHall,
      hostYear,
      sport,
      hall,
      playersNeeded,
      gameDate,
      gameTime,
      notes,
      hostCompanions,
    } = req.body;

    if (!hostName || !hostHall || !hostYear || !sport || !hall || !gameDate || !gameTime)
      return res.status(400).json({ error: "Please fill in all required fields." });
    if (!SPORTS.includes(sport))
      return res.status(400).json({ error: "Unknown sport." });

    const token = crypto.randomUUID();

    const { rows } = await pool.query(
      `INSERT INTO games
        (host_name, host_hall, host_year, sport, hall, players_needed, game_date, game_time, notes, host_companions, token)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [
        hostName.trim(),
        hostHall,
        hostYear,
        sport,
        hall,
        parseInt(playersNeeded, 10) || 1,
        gameDate,
        gameTime,
        notes ? notes.trim() : null,
        clampCompanions(hostCompanions),
        token,
      ]
    );
    const game = rows[0];
    // Fire notifications (don't make the host wait if mail is slow).
    notifySubscribers(game).catch((e) => console.error(e));
    // Return the token so the host's browser can manage/cancel this game later.
    res.json({ ok: true, game: { id: game.id, token } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not create the game. Try again." });
  }
});

// Host: update how many friends are coming with them
app.patch("/api/games/:id", async (req, res) => {
  try {
    const { token, hostCompanions } = req.body;
    const gameId = parseInt(req.params.id, 10);
    const { rows } = await pool.query("SELECT token FROM games WHERE id = $1", [gameId]);
    if (rows.length === 0)
      return res.status(404).json({ error: "That game no longer exists." });
    if (!token || token !== rows[0].token)
      return res.status(403).json({ error: "You can only edit a game you hosted." });

    await pool.query("UPDATE games SET host_companions = $1 WHERE id = $2", [
      clampCompanions(hostCompanions),
      gameId,
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update the game. Try again." });
  }
});

// Host: cancel the whole game (players cascade-delete)
app.delete("/api/games/:id", async (req, res) => {
  try {
    const { token } = req.body || {};
    const gameId = parseInt(req.params.id, 10);
    const { rows } = await pool.query("SELECT token FROM games WHERE id = $1", [gameId]);
    if (rows.length === 0) return res.json({ ok: true }); // already gone
    if (!token || token !== rows[0].token)
      return res.status(403).json({ error: "You can only cancel a game you hosted." });

    await pool.query("DELETE FROM games WHERE id = $1", [gameId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not cancel the game. Try again." });
  }
});

// List upcoming games with their players (tokens are NEVER sent to the client)
app.get("/api/games", async (_req, res) => {
  try {
    const { rows: games } = await pool.query(
      `SELECT id, host_name, host_hall, host_year, sport, hall, players_needed,
              game_date, game_time, notes, host_companions, created_at
       FROM games
       WHERE game_date >= CURRENT_DATE
       ORDER BY game_date ASC, game_time ASC`
    );
    const { rows: players } = await pool.query(
      `SELECT id, game_id, name, hall, year, companions FROM players
       WHERE game_id = ANY($1::int[]) ORDER BY created_at ASC`,
      [games.map((g) => g.id)]
    );
    const withPlayers = games.map((g) => ({
      ...g,
      players: players.filter((p) => p.game_id === g.id),
    }));
    res.json(withPlayers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load games." });
  }
});

// Join a game
app.post("/api/games/:id/join", async (req, res) => {
  try {
    const { name, hall, year, email, companions } = req.body;
    if (!name || !hall || !year)
      return res.status(400).json({ error: "Name, hall and year are required." });

    const gameId = parseInt(req.params.id, 10);
    const { rows } = await pool.query("SELECT * FROM games WHERE id = $1", [gameId]);
    if (rows.length === 0)
      return res.status(404).json({ error: "That game no longer exists." });
    const game = rows[0];

    const token = crypto.randomUUID();
    const { rows: inserted } = await pool.query(
      `INSERT INTO players (game_id, name, hall, year, email, companions, token)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [
        gameId,
        name.trim(),
        hall,
        year,
        email ? email.toLowerCase().trim() : null,
        clampCompanions(companions),
        token,
      ]
    );

    // If they gave an email while joining, subscribe them to this sport too.
    if (email && /^\S+@\S+\.\S+$/.test(email)) {
      await addSubscription(email, [game.sport]);
    }
    // Return id + token so their browser can edit/leave later.
    res.json({ ok: true, player: { id: inserted[0].id, token } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not join the game. Try again." });
  }
});

// Player: update how many friends are coming with them
app.patch("/api/games/:id/players/:playerId", async (req, res) => {
  try {
    const { token, companions } = req.body;
    const playerId = parseInt(req.params.playerId, 10);
    const { rows } = await pool.query("SELECT token FROM players WHERE id = $1", [playerId]);
    if (rows.length === 0)
      return res.status(404).json({ error: "You're not in this game anymore." });
    if (!token || token !== rows[0].token)
      return res.status(403).json({ error: "You can only edit your own spot." });

    await pool.query("UPDATE players SET companions = $1 WHERE id = $2", [
      clampCompanions(companions),
      playerId,
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update your spot. Try again." });
  }
});

// Player: leave a game
app.delete("/api/games/:id/players/:playerId", async (req, res) => {
  try {
    const { token } = req.body || {};
    const playerId = parseInt(req.params.playerId, 10);
    const { rows } = await pool.query("SELECT token FROM players WHERE id = $1", [playerId]);
    if (rows.length === 0) return res.json({ ok: true }); // already gone
    if (!token || token !== rows[0].token)
      return res.status(403).json({ error: "You can only remove your own spot." });

    await pool.query("DELETE FROM players WHERE id = $1", [playerId]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not leave the game. Try again." });
  }
});

const PORT = process.env.PORT || 3001;
initDb()
  .then(() => app.listen(PORT, () => console.log(`PlayKGP API on :${PORT}`)))
  .catch((err) => {
    console.error("Failed to start:", err);
    process.exit(1);
  });