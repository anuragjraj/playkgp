import { useEffect, useState } from "react";

// Where the backend lives. In production, set VITE_API_URL in Vercel to your
// Render URL (e.g. https://playkgp-api.onrender.com). Falls back to localhost.
const API = import.meta.env.VITE_API_URL || "http://localhost:3001";
const LOGO = "/iitkgp-logo.png";
const JSON_HEADERS = { "Content-Type": "application/json" };

const SPORTS = [
  { name: "Badminton", color: "#16a34a" },
  { name: "Football", color: "#f97316" },
  { name: "Cricket", color: "#0ea5e9" },
  { name: "Volleyball", color: "#eab308" },
  { name: "Basketball", color: "#dc2626" },
  { name: "Table Tennis", color: "#8b5cf6" },
];
const sportColor = (n) => SPORTS.find((s) => s.name === n)?.color || "#291973";

const HALLS = [
  "RPH", "RKH", "MS", "LLR", "MMM", "LBS", "Patel", "Nehru",
  "Azad", "HJB", "JCB", "VS", "Gokhale", "BC Roy", "VSRC2",
];

const YEARS = [
  "1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year",
  "M.Tech", "MSc", "MBA", "PhD", "Other",
];

/* -------------------- Local token storage --------------------
   No accounts: when you host or join, the server hands back a private
   token. We keep it in the browser so only you can edit/cancel/leave. */
const LS_HOST = "kgp_host_tokens"; // { [gameId]: token }
const LS_MINE = "kgp_my_players";  // { [gameId]: { playerId, token } }

function readLS(key) {
  try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch { return {}; }
}
function writeLS(key, obj) {
  try { localStorage.setItem(key, JSON.stringify(obj)); } catch { /* ignore */ }
}
const hostTokens = {
  get: (id) => readLS(LS_HOST)[id],
  set: (id, token) => { const m = readLS(LS_HOST); m[id] = token; writeLS(LS_HOST, m); },
  del: (id) => { const m = readLS(LS_HOST); delete m[id]; writeLS(LS_HOST, m); },
};
const myPlayers = {
  get: (id) => readLS(LS_MINE)[id],
  set: (id, v) => { const m = readLS(LS_MINE); m[id] = v; writeLS(LS_MINE, m); },
  del: (id) => { const m = readLS(LS_MINE); delete m[id]; writeLS(LS_MINE, m); },
};

export default function App() {
  return (
    <>
      <TopBar />
      <div className="wrap">
        <MainSection />
        <NotifySection />
      </div>
      <Footer />
    </>
  );
}

function TopBar() {
  return (
    <div className="topbar">
      <div className="wrap topbar-in">
        <div className="logo-lockup">
          <img src={LOGO} alt="IIT Kharagpur" />
          <div className="name">Play<span>KGP</span></div>
        </div>
        <div className="inst">Indian Institute of Technology<br />Kharagpur</div>
      </div>
    </div>
  );
}

/* -------------------- Host / Browse tabs (front and center) -------------------- */
function MainSection() {
  const [tab, setTab] = useState("browse");
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadGames() {
    setLoading(true);
    try {
      const r = await fetch(`${API}/api/games`);
      setGames(await r.json());
    } catch {
      setGames([]);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { loadGames(); }, []);

  return (
    <section className="section" id="play">
      <div className="intro">
        <h1>Find people to play with at IIT KGP.</h1>
        <p>Host a game at any hall ground or join one below. Followers of that sport get an email the moment it&rsquo;s posted.</p>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === "browse" ? "on" : ""}`} onClick={() => setTab("browse")}>
          Open games
        </button>
        <button className={`tab ${tab === "host" ? "on" : ""}`} onClick={() => setTab("host")}>
          Host a game
        </button>
      </div>

      {tab === "host" ? (
        <HostForm onCreated={() => { loadGames(); setTab("browse"); }} />
      ) : (
        <BrowseGames games={games} loading={loading} onChange={loadGames} />
      )}
    </section>
  );
}

function HostForm({ onCreated }) {
  const [f, setF] = useState({
    hostName: "", hostHall: "", hostYear: "", sport: "", hall: "",
    playersNeeded: "", gameDate: "", gameTime: "", notes: "", hostCompanions: 0,
  });
  const [state, setState] = useState({ msg: "", type: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setCompanions = (n) => setF({ ...f, hostCompanions: Math.max(0, n) });

  async function submit() {
    setBusy(true);
    setState({ msg: "", type: "" });
    try {
      const r = await fetch(`${API}/api/games`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(f),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Failed");
      // Remember our host token so we can manage/cancel this game later.
      if (data.game?.id && data.game?.token) hostTokens.set(data.game.id, data.game.token);
      onCreated();
    } catch (e) {
      setState({ msg: e.message, type: "err" });
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h3 className="section-title">Host a game</h3>
      <p className="section-sub">
        Fill this in and everyone following this sport gets an email instantly.
      </p>

      <div className="grid">
        <div className="field">
          <label>Your name</label>
          <input value={f.hostName} onChange={set("hostName")} placeholder="e.g. Arjun" />
        </div>
        <div className="field">
          <label>Your hall</label>
          <select value={f.hostHall} onChange={set("hostHall")}>
            <option value="">Select hall</option>
            {HALLS.map((h) => <option key={h}>{h}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Your year</label>
          <select value={f.hostYear} onChange={set("hostYear")}>
            <option value="">Select year</option>
            {YEARS.map((y) => <option key={y}>{y}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Sport</label>
          <select value={f.sport} onChange={set("sport")}>
            <option value="">Select sport</option>
            {SPORTS.map((s) => <option key={s.name}>{s.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Ground (which hall)</label>
          <select value={f.hall} onChange={set("hall")}>
            <option value="">Select ground</option>
            {HALLS.map((h) => <option key={h}>{h}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Players needed <span className="opt">(total)</span></label>
          <input type="number" min="1" value={f.playersNeeded} onChange={set("playersNeeded")} placeholder="e.g. 4" />
        </div>
        <div className="field">
          <label>Date</label>
          <input type="date" value={f.gameDate} onChange={set("gameDate")} />
        </div>
        <div className="field">
          <label>Time</label>
          <input type="time" value={f.gameTime} onChange={set("gameTime")} />
        </div>
        <div className="field full">
          <label>Friends coming with you <span className="opt">(besides you)</span></label>
          <Stepper value={f.hostCompanions} onChange={setCompanions} suffix="with me" />
        </div>
        <div className="field full">
          <label>Notes <span className="opt">(optional)</span></label>
          <textarea value={f.notes} onChange={set("notes")} placeholder="Bring your own racquet, casual game, etc." />
        </div>
      </div>

      <button className="btn dark" onClick={submit} disabled={busy}>
        {busy ? "Posting…" : "Post game & notify players"}
      </button>
      {state.msg && <p className={`msg ${state.type}`}>{state.msg}</p>}
    </div>
  );
}

function BrowseGames({ games, loading, onChange }) {
  if (loading) return <div className="card empty">Loading games…</div>;
  if (games.length === 0)
    return (
      <div className="card empty">
        No games yet. Switch to <b>Host a game</b> and set one up - everyone
        following that sport gets an email right away.
      </div>
    );
  return (
    <div className="games">
      {games.map((g) => <GameCard key={g.id} g={g} onChange={onChange} />)}
    </div>
  );
}

/* Small +/- number control, reused in a few places */
function Stepper({ value, onChange, min = 0, max = 50, suffix = "", disabled = false }) {
  return (
    <div className="stepper">
      <button type="button" onClick={() => onChange(value - 1)} disabled={disabled || value <= min}>−</button>
      <span className="val"><b>{value}</b>{suffix ? ` ${suffix}` : ""}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={disabled || value >= max}>+</button>
    </div>
  );
}

function GameCard({ g, onChange }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const date = new Date(g.game_date).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short",
  });

  // Headcount counts real people: the host + their friends, plus every
  // joiner + their friends.
  const hostHeads = 1 + (g.host_companions || 0);
  const playerHeads = (g.players || []).reduce((a, p) => a + 1 + (p.companions || 0), 0);
  const filled = hostHeads + playerHeads;
  const needed = g.players_needed;
  const left = Math.max(0, needed - filled);
  const full = filled >= needed;

  const hostToken = hostTokens.get(g.id);
  const mine = myPlayers.get(g.id); // { playerId, token } | undefined
  const isHost = !!hostToken;
  const myRow = mine ? (g.players || []).find((p) => p.id === mine.playerId) : null;
  const isJoined = !!myRow;

  async function call(url, method, body) {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch(url, { method, headers: JSON_HEADERS, body: JSON.stringify(body) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Failed");
      return true;
    } catch (e) {
      setErr(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function setHostCompanions(n) {
    if (await call(`${API}/api/games/${g.id}`, "PATCH", { token: hostToken, hostCompanions: n }))
      onChange();
  }
  async function cancelGame() {
    if (!window.confirm("Cancel this game for everyone?")) return;
    if (await call(`${API}/api/games/${g.id}`, "DELETE", { token: hostToken })) {
      hostTokens.del(g.id);
      onChange();
    }
  }
  async function setMyCompanions(n) {
    if (await call(`${API}/api/games/${g.id}/players/${mine.playerId}`, "PATCH", { token: mine.token, companions: n }))
      onChange();
  }
  async function leaveGame() {
    if (await call(`${API}/api/games/${g.id}/players/${mine.playerId}`, "DELETE", { token: mine.token })) {
      myPlayers.del(g.id);
      onChange();
    }
  }

  return (
    <div className="game" style={{ "--sport": sportColor(g.sport) }}>
      <div className="top">
        <div>
          <div className="sport">{g.sport}</div>
          <div className="where">
            at {g.hall} ground · hosted by {g.host_name} ({g.host_hall}, {g.host_year})
            {g.host_companions > 0 && ` · +${g.host_companions} with them`}
          </div>
        </div>
        <div className="when">
          <div className="d">{date}</div>
          <div className="t">{g.game_time}</div>
        </div>
      </div>

      <div className="meta">
        <span className="stat">Players needed <b>{needed}</b></span>
        <span className="stat">Coming so far <b>{filled}</b></span>
        {full
          ? <span className="full-tag">Full</span>
          : <span className="stat">Spots left <b>{left}</b></span>}
      </div>

      {g.notes && <div className="notes">{g.notes}</div>}

      <div className="roster">
        <span className="pill host">
          {g.host_name} (host){g.host_companions > 0 ? ` +${g.host_companions}` : ""} · {g.host_hall}
        </span>
        {(g.players || []).map((p) => (
          <span className={`pill ${mine && p.id === mine.playerId ? "me" : ""}`} key={p.id}>
            {p.name}{p.companions > 0 ? ` +${p.companions}` : ""} · {p.hall} · {p.year}
          </span>
        ))}
      </div>

      {/* Controls depend on who you are for this game */}
      {isHost ? (
        <div className="controls">
          <span className="ctl-label">Coming with you:</span>
          <Stepper value={g.host_companions || 0} onChange={setHostCompanions} suffix="friends" disabled={busy} />
          <button className="btn small ghost danger" onClick={cancelGame} disabled={busy}>Cancel game</button>
        </div>
      ) : isJoined ? (
        <div className="controls">
          <span className="ctl-label">Coming with you:</span>
          <Stepper value={myRow.companions || 0} onChange={setMyCompanions} suffix="friends" disabled={busy} />
          <button className="btn small ghost danger" onClick={leaveGame} disabled={busy}>Leave game</button>
        </div>
      ) : open ? (
        <JoinBox game={g} onDone={() => { setOpen(false); onChange(); }} onCancel={() => setOpen(false)} />
      ) : (
        <button className="btn small" onClick={() => setOpen(true)}>I'm in</button>
      )}

      {err && <p className="msg err">{err}</p>}
    </div>
  );
}

function JoinBox({ game, onDone, onCancel }) {
  const [f, setF] = useState({ name: "", hall: "", year: "", email: "", companions: 0 });
  const [state, setState] = useState({ msg: "", type: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setCompanions = (n) => setF({ ...f, companions: Math.max(0, n) });

  async function submit() {
    if (!f.name || !f.hall || !f.year)
      return setState({ msg: "Name, hall and year are needed.", type: "err" });
    setBusy(true);
    setState({ msg: "", type: "" });
    try {
      const r = await fetch(`${API}/api/games/${game.id}/join`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(f),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Failed");
      // Remember our spot so we can edit/leave later.
      if (data.player?.id && data.player?.token)
        myPlayers.set(game.id, { playerId: data.player.id, token: data.player.token });
      onDone();
    } catch (e) {
      setState({ msg: e.message, type: "err" });
      setBusy(false);
    }
  }

  return (
    <div className="join">
      <div className="grid">
        <div className="field">
          <label>Name</label>
          <input value={f.name} onChange={set("name")} placeholder="Your name" />
        </div>
        <div className="field">
          <label>Hall</label>
          <select value={f.hall} onChange={set("hall")}>
            <option value="">Select hall</option>
            {HALLS.map((h) => <option key={h}>{h}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Year</label>
          <select value={f.year} onChange={set("year")}>
            <option value="">Select year</option>
            {YEARS.map((y) => <option key={y}>{y}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Email <span className="opt">(optional — for {game.sport} alerts)</span></label>
          <input type="email" value={f.email} onChange={set("email")} placeholder="you@gmail.com" />
        </div>
        <div className="field full">
          <label>Friends coming with you <span className="opt">(besides you)</span></label>
          <Stepper value={f.companions} onChange={setCompanions} suffix="with me" />
        </div>
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <button className="btn small" onClick={submit} disabled={busy}>
          {busy ? "Joining…" : "Join game"}
        </button>
        <button className="btn small ghost" onClick={onCancel}>Cancel</button>
      </div>
      {state.msg && <p className={`msg ${state.type}`}>{state.msg}</p>}
    </div>
  );
}

/* -------------------- Notifications (secondary, at the bottom) -------------------- */
function NotifySection() {
  const [email, setEmail] = useState("");
  const [picked, setPicked] = useState([]);
  const [state, setState] = useState({ msg: "", type: "" });
  const [busy, setBusy] = useState(false);

  const allOn = picked.length === SPORTS.length;
  const toggle = (name) =>
    setPicked((p) => (p.includes(name) ? p.filter((x) => x !== name) : [...p, name]));
  const toggleAll = () => setPicked(allOn ? [] : SPORTS.map((s) => s.name));

  async function submit() {
    if (!email) return setState({ msg: "Add your email first.", type: "err" });
    if (picked.length === 0)
      return setState({ msg: "Tick at least one sport (or Select all).", type: "err" });
    setBusy(true);
    setState({ msg: "", type: "" });
    try {
      const r = await fetch(`${API}/api/subscribe`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ email, sports: picked }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Failed");
      setState({ msg: "Done! You'll get an email whenever one of these is posted.", type: "ok" });
      setEmail("");
      setPicked([]);
    } catch (e) {
      setState({ msg: e.message, type: "err" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section" id="notify">
      <div className="card notify">
        <div className="head">
          <div className="bell">🔔</div>
          <h2>Get an email when a game is posted</h2>
        </div>
        <p className="hint">
           Enter your email and choose your sports, and we'll email you each time a new game in them is posted. No account needed.
        </p>

        <div className="field">
          <label>Your email</label>
          <input
            type="email"
            placeholder="you@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="pick-head">
          <label>Sports you want alerts for</label>
          <span className="note">Choose as many as you like</span>
        </div>
        <div className="pick-head" style={{ marginTop: 2 }}>
          <span className="count">
            {picked.length === 0
              ? "None selected yet"
              : `${picked.length} sport${picked.length > 1 ? "s" : ""} selected`}
          </span>
        </div>

        <div className="checkgrid">
          <button
            type="button"
            className={`checkitem all ${allOn ? "on" : ""}`}
            aria-pressed={allOn}
            onClick={toggleAll}
          >
            <span className="box">{allOn ? "✓" : ""}</span>
            {allOn ? "All sports selected" : "Select all sports"}
          </button>

          {SPORTS.map((s) => {
            const on = picked.includes(s.name);
            return (
              <button
                type="button"
                key={s.name}
                className={`checkitem ${on ? "on" : ""}`}
                aria-pressed={on}
                onClick={() => toggle(s.name)}
              >
                <span className="box">{on ? "✓" : ""}</span>
                {s.name}
                <span className="sportdot" style={{ background: s.color }} />
              </button>
            );
          })}
        </div>

        <button className="btn" onClick={submit} disabled={busy}>
          {busy ? "Saving…" : "Notify me"}
        </button>
        {state.msg && <p className={`msg ${state.type}`}>{state.msg}</p>}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer>
      <div className="fl">
        <img src={LOGO} alt="" />
        <span>PlayKGP</span>
      </div>
      Made for IIT Kharagpur students · Play more, wait less.
    </footer>
  );
}