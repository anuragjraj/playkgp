import express from "express";
import cors from "cors";
import nodemailer from "nodemailer";
import pg from "pg";
import dotenv from "dotenv";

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

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e5e5e5;border-radius:12px;overflow:hidden">
      <div style="background:#0b3d2e;color:#fff;padding:20px 24px">
        <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;opacity:.8">PlayKGP</div>
        <div style="font-size:22px;font-weight:bold;margin-top:4px">New ${game.sport} game!</div>
      </div>
      <div style="padding:24px;color:#222;font-size:15px;line-height:1.6">
        <p style="margin-top:0"><strong>${game.host_name}</strong> (${game.host_hall}, ${game.host_year}) is hosting a game.</p>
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
    } = req.body;

    if (!hostName || !hostHall || !hostYear || !sport || !hall || !gameDate || !gameTime)
      return res.status(400).json({ error: "Please fill in all required fields." });
    if (!SPORTS.includes(sport))
      return res.status(400).json({ error: "Unknown sport." });

    const { rows } = await pool.query(
      `INSERT INTO games
        (host_name, host_hall, host_year, sport, hall, players_needed, game_date, game_time, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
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
      ]
    );
    const game = rows[0];
    // Fire notifications (don't make the host wait if mail is slow).
    notifySubscribers(game).catch((e) => console.error(e));
    res.json({ ok: true, game });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not create the game. Try again." });
  }
});

// List upcoming games with their players
app.get("/api/games", async (_req, res) => {
  try {
    const { rows: games } = await pool.query(
      `SELECT * FROM games
       WHERE game_date >= CURRENT_DATE
       ORDER BY game_date ASC, game_time ASC`
    );
    const { rows: players } = await pool.query(
      `SELECT id, game_id, name, hall, year FROM players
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
    const { name, hall, year, email } = req.body;
    if (!name || !hall || !year)
      return res.status(400).json({ error: "Name, hall and year are required." });

    const gameId = parseInt(req.params.id, 10);
    const { rows } = await pool.query("SELECT * FROM games WHERE id = $1", [gameId]);
    if (rows.length === 0)
      return res.status(404).json({ error: "That game no longer exists." });
    const game = rows[0];

    await pool.query(
      `INSERT INTO players (game_id, name, hall, year, email)
       VALUES ($1,$2,$3,$4,$5)`,
      [gameId, name.trim(), hall, year, email ? email.toLowerCase().trim() : null]
    );

    // If they gave an email while joining, subscribe them to this sport too.
    if (email && /^\S+@\S+\.\S+$/.test(email)) {
      await addSubscription(email, [game.sport]);
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not join the game. Try again." });
  }
});

const PORT = process.env.PORT || 3001;
initDb()
  .then(() => app.listen(PORT, () => console.log(`PlayKGP API on :${PORT}`)))
  .catch((err) => {
    console.error("Failed to start:", err);
    process.exit(1);
  });
