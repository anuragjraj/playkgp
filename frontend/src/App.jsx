import { useState } from "react";

/* =========================================================================
   PlayKGP — dark "floodlit evening game" redesign

   This file is a self-contained PREVIEW: the network calls are swapped for
   in-memory mock data so you can see and click the design. Every className
   is IDENTICAL to your real App.jsx, so to ship this look you only need the
   <style> block below — drop it into your project's CSS (e.g. index.css),
   replacing your old styles, and your real fetch/localStorage App.jsx keeps
   working unchanged.
   ========================================================================= */

const SPORTS = [
  { name: "Badminton", color: "#22c55e" },
  { name: "Football", color: "#fb923c" },
  { name: "Cricket", color: "#38bdf8" },
  { name: "Volleyball", color: "#facc15" },
  { name: "Basketball", color: "#f43f5e" },
  { name: "Table Tennis", color: "#a78bfa" },
];
const sportColor = (n) => SPORTS.find((s) => s.name === n)?.color || "#7c6cff";

const HALLS = [
  "RPH", "RKH", "MS", "LLR", "MMM", "LBS", "Patel", "Nehru",
  "Azad", "HJB", "JCB", "VS", "Gokhale", "BC Roy", "VSRC2",
];

const YEARS = [
  "1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year",
  "M.Tech", "MSc", "MBA", "PhD", "Other",
];

/* ---- date helpers for seed data ---- */
const iso = (d) => d.toISOString().slice(0, 10);
const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

let PID = 100;
const SEED = [
  // {
  //   id: 1, sport: "Badminton", hall: "LLR", host_name: "Arjun",
  //   host_hall: "RPH", host_year: "3rd Year", host_companions: 1,
  //   players_needed: 4, game_date: inDays(0), game_time: "18:30",
  //   notes: "Bring your own racquet. Casual doubles, all levels welcome.",
  //   players: [{ id: 11, name: "Meera", hall: "MS", year: "2nd Year", companions: 0 }],
  // },
  // {
  //   id: 2, sport: "Football", hall: "MMM", host_name: "Ravi",
  //   host_hall: "Nehru", host_year: "M.Tech", host_companions: 3,
  //   players_needed: 10, game_date: inDays(1), game_time: "17:00",
  //   notes: "5-a-side under the lights. Studs recommended.",
  //   players: [
  //     { id: 12, name: "Kabir", hall: "Patel", year: "4th Year", companions: 1 },
  //     { id: 13, name: "Neha", hall: "SNVH", year: "1st Year", companions: 0 },
  //   ],
  // },
  // {
  //   id: 3, sport: "Basketball", hall: "Azad", host_name: "Ishaan",
  //   host_hall: "Azad", host_year: "2nd Year", host_companions: 0,
  //   players_needed: 6, game_date: inDays(2), game_time: "20:00",
  //   notes: "",
  //   players: [
  //     { id: 14, name: "Dev", hall: "JCB", year: "3rd Year", companions: 0 },
  //     { id: 15, name: "Sana", hall: "MS", year: "PhD", companions: 1 },
  //     { id: 16, name: "Rohit", hall: "VS", year: "5th Year", companions: 0 },
  //   ],
  // },
];

export default function App() {
  return (
    <>
      <style>{CSS}</style>
      <div className="app-root">
        <TopBar />
        <div className="wrap">
          <MainSection />
          <NotifySection />
        </div>
        <Footer />
      </div>
    </>
  );
}

function LogoMark() {
  // Inline stand-in for /iitkgp-logo.png so the preview looks intact.
  return (
    <svg viewBox="0 0 40 40" className="logo-mark" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
      <text x="20" y="25" textAnchor="middle" fontSize="13" fontWeight="800"
        fontFamily="'Bricolage Grotesque', sans-serif" fill="currentColor">KGP</text>
    </svg>
  );
}

function TopBar() {
  return (
    <div className="topbar">
      <div className="wrap topbar-in">
        <div className="logo-lockup">
          <LogoMark />
          <div className="name">Play<span>KGP</span></div>
        </div>
        <div className="inst">Indian Institute of Technology<br />Kharagpur</div>
      </div>
    </div>
  );
}

/* -------------------- Host / Browse tabs -------------------- */
function MainSection() {
  const [tab, setTab] = useState("browse");
  const [games, setGames] = useState(SEED);
  const [hostSet, setHostSet] = useState(() => new Set());
  const [mine, setMine] = useState({}); // { [gameId]: playerId }

  const createGame = (f) => {
    const id = Date.now();
    const g = {
      id, sport: f.sport, hall: f.hall, host_name: f.hostName,
      host_hall: f.hostHall, host_year: f.hostYear,
      host_companions: Number(f.hostCompanions) || 0,
      players_needed: Number(f.playersNeeded) || 1,
      game_date: f.gameDate || inDays(0), game_time: f.gameTime || "18:00",
      notes: f.notes || "", players: [],
    };
    setGames((gs) => [g, ...gs]);
    setHostSet((s) => new Set(s).add(id));
    setTab("browse");
  };

  const joinGame = (gid, f) => {
    const pid = ++PID;
    setGames((gs) => gs.map((g) => g.id === gid
      ? { ...g, players: [...g.players, { id: pid, name: f.name, hall: f.hall, year: f.year, companions: Number(f.companions) || 0 }] }
      : g));
    setMine((m) => ({ ...m, [gid]: pid }));
  };

  const patchHost = (gid, n) =>
    setGames((gs) => gs.map((g) => g.id === gid ? { ...g, host_companions: n } : g));
  const cancelGame = (gid) => {
    setGames((gs) => gs.filter((g) => g.id !== gid));
    setHostSet((s) => { const c = new Set(s); c.delete(gid); return c; });
  };
  const patchMine = (gid, pid, n) =>
    setGames((gs) => gs.map((g) => g.id === gid
      ? { ...g, players: g.players.map((p) => p.id === pid ? { ...p, companions: n } : p) } : g));
  const leaveGame = (gid, pid) => {
    setGames((gs) => gs.map((g) => g.id === gid
      ? { ...g, players: g.players.filter((p) => p.id !== pid) } : g));
    setMine((m) => { const c = { ...m }; delete c[gid]; return c; });
  };

  return (
    <section className="section" id="play">
      <div className="intro">
        <div className="eyebrow">Campus pickup · hall grounds</div>
        <h1>Find people to play with at IIT&nbsp;KGP.</h1>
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
        <HostForm onCreate={createGame} />
      ) : (
        <BrowseGames
          games={games} hostSet={hostSet} mine={mine}
          onJoin={joinGame} onPatchHost={patchHost} onCancel={cancelGame}
          onPatchMine={patchMine} onLeave={leaveGame}
        />
      )}
    </section>
  );
}

function HostForm({ onCreate }) {
  const [f, setF] = useState({
    hostName: "", hostHall: "", hostYear: "", sport: "", hall: "",
    playersNeeded: "", gameDate: "", gameTime: "", notes: "", hostCompanions: 0,
  });
  const [state, setState] = useState({ msg: "", type: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setCompanions = (n) => setF({ ...f, hostCompanions: Math.max(0, n) });

  function submit() {
    if (!f.hostName || !f.sport || !f.hall)
      return setState({ msg: "Your name, sport and ground are needed.", type: "err" });
    onCreate(f);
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
          <Stepper value={f.hostCompanions} onChange={setCompanions} suffix="friends" />
        </div>
        <div className="field full">
          <label>Notes <span className="opt">(optional)</span></label>
          <textarea value={f.notes} onChange={set("notes")} placeholder="Bring your own racquet, casual game, etc." />
        </div>
      </div>

      <button className="btn dark" onClick={submit}>
        Post game &amp; notify players
      </button>
      {state.msg && <p className={`msg ${state.type}`}>{state.msg}</p>}
    </div>
  );
}

function BrowseGames({ games, hostSet, mine, onJoin, onPatchHost, onCancel, onPatchMine, onLeave }) {
  if (games.length === 0)
    return (
      <div className="card empty">
        No games yet. Switch to <b>Host a game</b> and set one up - everyone
        following that sport gets an email right away.
      </div>
    );
  return (
    <div className="games">
      {games.map((g) => (
        <GameCard
          key={g.id} g={g}
          isHost={hostSet.has(g.id)}
          myPlayerId={mine[g.id]}
          onJoin={onJoin} onPatchHost={onPatchHost} onCancel={onCancel}
          onPatchMine={onPatchMine} onLeave={onLeave}
        />
      ))}
    </div>
  );
}

/* Small +/- number control */
function Stepper({ value, onChange, min = 0, max = 50, suffix = "", disabled = false }) {
  return (
    <div className="stepper">
      <button type="button" onClick={() => onChange(value - 1)} disabled={disabled || value <= min} aria-label="decrease">−</button>
      <span className="val"><b>{value}</b>{suffix ? ` ${suffix}` : ""}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label="increase">+</button>
    </div>
  );
}

function GameCard({ g, isHost, myPlayerId, onJoin, onPatchHost, onCancel, onPatchMine, onLeave }) {
  const [open, setOpen] = useState(false);

  const date = new Date(g.game_date).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short",
  });

  const hostHeads = 1 + (g.host_companions || 0);
  const playerHeads = (g.players || []).reduce((a, p) => a + 1 + (p.companions || 0), 0);
  const filled = hostHeads + playerHeads;
  const needed = g.players_needed;
  const left = Math.max(0, needed - filled);
  const full = filled >= needed;

  const myRow = myPlayerId ? (g.players || []).find((p) => p.id === myPlayerId) : null;
  const isJoined = !!myRow;

  function cancelGame() {
    if (window.confirm("Cancel this game for everyone?")) onCancel(g.id);
  }

  return (
    <div className={`game ${full ? "is-full" : ""}`} style={{ "--sport": sportColor(g.sport) }}>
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
          <span className={`pill ${myPlayerId && p.id === myPlayerId ? "me" : ""}`} key={p.id}>
            {p.name}{p.companions > 0 ? ` +${p.companions}` : ""} · {p.hall} · {p.year}
          </span>
        ))}
      </div>

      {isHost ? (
        <div className="controls">
          <span className="ctl-label">Coming with you:</span>
          <Stepper value={g.host_companions || 0} onChange={(n) => onPatchHost(g.id, Math.max(0, n))} suffix="friends" />
          <button className="btn small ghost danger" onClick={cancelGame}>Cancel game</button>
        </div>
      ) : isJoined ? (
        <div className="controls">
          <span className="ctl-label">Coming with you:</span>
          <Stepper value={myRow.companions || 0} onChange={(n) => onPatchMine(g.id, myPlayerId, Math.max(0, n))} suffix="friends" />
          <button className="btn small ghost danger" onClick={() => onLeave(g.id, myPlayerId)}>Leave game</button>
        </div>
      ) : open ? (
        <JoinBox game={g} onSubmit={(f) => { onJoin(g.id, f); setOpen(false); }} onCancel={() => setOpen(false)} />
      ) : (
        <button className="btn small" onClick={() => setOpen(true)} disabled={full}>
          {full ? "Game is full" : "I'm in"}
        </button>
      )}
    </div>
  );
}

function JoinBox({ game, onSubmit, onCancel }) {
  const [f, setF] = useState({ name: "", hall: "", year: "", email: "", companions: 0 });
  const [state, setState] = useState({ msg: "", type: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setCompanions = (n) => setF({ ...f, companions: Math.max(0, n) });

  function submit() {
    if (!f.name || !f.hall || !f.year)
      return setState({ msg: "Name, hall and year are needed.", type: "err" });
    onSubmit(f);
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
          <Stepper value={f.companions} onChange={setCompanions} suffix="friends" />
        </div>
      </div>
      <div className="join-actions">
        <button className="btn small" onClick={submit}>Join game</button>
        <button className="btn small ghost" onClick={onCancel}>Cancel</button>
      </div>
      {state.msg && <p className={`msg ${state.type}`}>{state.msg}</p>}
    </div>
  );
}

/* -------------------- Notifications -------------------- */
function NotifySection() {
  const [email, setEmail] = useState("");
  const [picked, setPicked] = useState([]);
  const [state, setState] = useState({ msg: "", type: "" });

  const allOn = picked.length === SPORTS.length;
  const toggle = (name) =>
    setPicked((p) => (p.includes(name) ? p.filter((x) => x !== name) : [...p, name]));
  const toggleAll = () => setPicked(allOn ? [] : SPORTS.map((s) => s.name));

  function submit() {
    if (!email) return setState({ msg: "Add your email first.", type: "err" });
    if (picked.length === 0)
      return setState({ msg: "Tick at least one sport (or Select all).", type: "err" });
    setState({ msg: "Done! You'll get an email whenever one of these is posted.", type: "ok" });
    setEmail("");
    setPicked([]);
  }

  return (
    <section className="section" id="notify">
      <div className="card notify">
        <div className="head">
          <div className="bell">🔔</div>
          <h2>Get an email when a game is posted</h2>
        </div>
        <p className="hint">
          Enter your email and choose your sports, and we&rsquo;ll email you each time a new game in them is posted. No account needed.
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
                style={{ "--sport": s.color }}
              >
                <span className="box">{on ? "✓" : ""}</span>
                {s.name}
                <span className="sportdot" style={{ background: s.color }} />
              </button>
            );
          })}
        </div>

        <button className="btn" onClick={submit}>Notify me</button>
        {state.msg && <p className={`msg ${state.type}`}>{state.msg}</p>}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer>
      <div className="fl">
        <LogoMark />
        <span>PlayKGP</span>
      </div>
      Made for IIT Kharagpur students · Play more, wait less.
    </footer>
  );
}

/* =========================================================================
   THE DARK THEME  — this is the only part you need for your real app.
   Copy everything between the backticks into your project's CSS file.
   ========================================================================= */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&display=swap');

:root{
  --bg:#08071a;
  --bg-band:#0c0a24;
  --surface:#141235;
  --surface-2:#1a1748;
  --surface-3:#211d57;
  --line:rgba(255,255,255,.09);
  --line-2:rgba(255,255,255,.16);
  --text:#eceafb;
  --muted:#9a95c8;
  --muted-2:#736ea1;
  --brand:#7c6cff;
  --brand-2:#a99bff;
  --brand-ink:#0a0820;
  --danger:#ff6b81;
  --ok:#34d399;
  --display:'Bricolage Grotesque', system-ui, sans-serif;
  --body:'Inter', system-ui, sans-serif;
  --mono:'JetBrains Mono', ui-monospace, monospace;
  --radius:18px;
}

*{ box-sizing:border-box; }

.app-root{
  min-height:100vh;
  font-family:var(--body);
  color:var(--text);
  background:
    radial-gradient(900px 460px at 50% -160px, rgba(124,108,255,.28), transparent 70%),
    radial-gradient(700px 380px at 88% 8%, rgba(56,189,248,.08), transparent 70%),
    var(--bg);
  -webkit-font-smoothing:antialiased;
}

.wrap{ width:min(760px, 92vw); margin-inline:auto; }

/* ---------- Top bar ---------- */
.topbar{
  border-bottom:1px solid var(--line);
  background:linear-gradient(180deg, rgba(124,108,255,.10), transparent);
  backdrop-filter:blur(6px);
  position:sticky; top:0; z-index:20;
}
.topbar-in{ display:flex; align-items:center; justify-content:space-between; padding:16px 0; }
.logo-lockup{ display:flex; align-items:center; gap:12px; }
.logo-mark{ width:38px; height:38px; color:var(--brand-2);
  filter:drop-shadow(0 0 10px rgba(124,108,255,.45)); }
.logo-lockup .name{ font-family:var(--display); font-weight:800; font-size:22px; letter-spacing:-.02em; }
.logo-lockup .name span{ color:var(--brand-2); }
.inst{ text-align:right; font-size:11.5px; line-height:1.35; color:var(--muted); text-transform:uppercase; letter-spacing:.14em; }

/* ---------- Sections ---------- */
.section{ padding:44px 0; }
#play{ padding-top:52px; }

.intro{ text-align:center; margin-bottom:30px; }
.eyebrow{
  display:inline-block; font-family:var(--mono); font-size:11px; font-weight:600;
  letter-spacing:.22em; text-transform:uppercase; color:var(--brand-2);
  padding:6px 12px; border:1px solid var(--line-2); border-radius:999px;
  background:rgba(124,108,255,.08); margin-bottom:18px;
}
.intro h1{
  font-family:var(--display); font-weight:800; font-size:clamp(30px, 6vw, 46px);
  line-height:1.04; letter-spacing:-.025em; margin:0 0 14px; text-wrap:balance;
}
.intro p{ max-width:52ch; margin:0 auto; color:var(--muted); font-size:15.5px; line-height:1.6; }

/* ---------- Tabs (segmented control) ---------- */
.tabs{
  display:grid; grid-template-columns:1fr 1fr; gap:4px;
  background:var(--surface); border:1px solid var(--line);
  border-radius:14px; padding:5px; margin:0 auto 22px; max-width:360px;
}
.tab{
  font-family:var(--body); font-weight:600; font-size:14px; color:var(--muted);
  background:transparent; border:0; border-radius:10px; padding:11px 10px; cursor:pointer;
  transition:color .18s, background .18s;
}
.tab:hover{ color:var(--text); }
.tab.on{ color:var(--brand-ink); background:linear-gradient(180deg,var(--brand-2),var(--brand));
  box-shadow:0 6px 18px -8px rgba(124,108,255,.9); }

/* ---------- Cards ---------- */
.card{
  background:linear-gradient(180deg, rgba(255,255,255,.02), transparent), var(--surface);
  border:1px solid var(--line); border-radius:var(--radius);
  padding:26px; box-shadow:0 24px 60px -40px rgba(0,0,0,.9);
}
.card.empty{ text-align:center; color:var(--muted); padding:40px 26px; }
.card.empty b{ color:var(--text); }
.section-title{ font-family:var(--display); font-weight:700; font-size:21px; margin:0 0 4px; letter-spacing:-.01em; }
.section-sub{ color:var(--muted); font-size:14px; margin:0 0 22px; }

/* ---------- Forms ---------- */
.grid{ display:grid; grid-template-columns:1fr 1fr; gap:14px; }
.field{ display:flex; flex-direction:column; gap:7px; }
.field.full{ grid-column:1 / -1; }
label{ font-size:12.5px; font-weight:600; color:var(--muted); letter-spacing:.01em; }
label .opt{ color:var(--muted-2); font-weight:500; }
input, select, textarea{
  font-family:var(--body); font-size:14.5px; color:var(--text);
  background:var(--surface-2); border:1px solid var(--line-2); border-radius:11px;
  padding:11px 13px; outline:none; transition:border-color .15s, box-shadow .15s, background .15s;
}
input::placeholder, textarea::placeholder{ color:var(--muted-2); }
textarea{ min-height:82px; resize:vertical; }
select{ appearance:none; cursor:pointer;
  background-image:linear-gradient(45deg, transparent 50%, var(--muted) 50%), linear-gradient(135deg, var(--muted) 50%, transparent 50%);
  background-position:calc(100% - 18px) 52%, calc(100% - 13px) 52%;
  background-size:5px 5px, 5px 5px; background-repeat:no-repeat; padding-right:34px; }
select option{ background:var(--surface-2); color:var(--text); }
input:focus, select:focus, textarea:focus{
  border-color:var(--brand); background:var(--surface-3);
  box-shadow:0 0 0 3px rgba(124,108,255,.22);
}
input[type="date"], input[type="time"]{ color-scheme:dark; }

/* ---------- Buttons ---------- */
.btn{
  font-family:var(--body); font-weight:700; font-size:14.5px; cursor:pointer;
  color:var(--brand-ink); background:linear-gradient(180deg,var(--brand-2),var(--brand));
  border:0; border-radius:12px; padding:13px 20px; margin-top:20px;
  transition:transform .12s, box-shadow .18s, filter .18s;
  box-shadow:0 12px 30px -14px rgba(124,108,255,.95);
}
.btn:hover{ transform:translateY(-1px); filter:brightness(1.05); }
.btn:active{ transform:translateY(0); }
.btn:disabled{ opacity:.5; cursor:not-allowed; transform:none; filter:none; }
.btn.dark{ background:linear-gradient(180deg,var(--brand-2),var(--brand)); }
.btn.small{ font-size:13.5px; padding:9px 15px; margin-top:0; border-radius:10px; }
.btn.ghost{
  background:transparent; color:var(--text);
  border:1px solid var(--line-2); box-shadow:none;
}
.btn.ghost:hover{ border-color:var(--brand); color:var(--brand-2); filter:none; }
.btn.ghost.danger{ color:var(--danger); border-color:rgba(255,107,129,.4); }
.btn.ghost.danger:hover{ border-color:var(--danger); background:rgba(255,107,129,.08); }

.msg{ margin:14px 0 0; font-size:13.5px; font-weight:500; }
.msg.err{ color:var(--danger); }
.msg.ok{ color:var(--ok); }

/* ---------- Stepper ---------- */
.stepper{ display:inline-flex; align-items:center; gap:2px;
  background:var(--surface-2); border:1px solid var(--line-2); border-radius:11px; padding:3px; width:max-content; }
.stepper button{
  width:32px; height:32px; border:0; border-radius:8px; cursor:pointer;
  background:transparent; color:var(--brand-2); font-size:19px; line-height:1; font-weight:700;
  transition:background .15s;
}
.stepper button:hover:not(:disabled){ background:rgba(124,108,255,.18); }
.stepper button:disabled{ color:var(--muted-2); cursor:not-allowed; }
.stepper .val{ min-width:96px; text-align:center; font-size:13px; color:var(--muted); }
.stepper .val b{ font-family:var(--mono); color:var(--text); font-size:14px; margin-right:2px; }

/* ---------- Game cards (the signature) ---------- */
.games{ display:flex; flex-direction:column; gap:16px; }
.game{
  position:relative; overflow:hidden;
  background:linear-gradient(180deg, rgba(255,255,255,.025), transparent), var(--surface);
  border:1px solid var(--line); border-radius:var(--radius); padding:22px 24px 22px 28px;
  transition:transform .16s, border-color .16s, box-shadow .16s;
}
.game::before{
  content:""; position:absolute; left:0; top:0; bottom:0; width:5px;
  background:var(--sport); box-shadow:0 0 20px 0 var(--sport);
}
.game::after{
  content:""; position:absolute; inset:0 0 auto 0; height:120px; pointer-events:none;
  background:radial-gradient(140px 90px at 30px -20px, color-mix(in srgb, var(--sport) 26%, transparent), transparent 70%);
}
.game:hover{ transform:translateY(-2px); border-color:var(--line-2);
  box-shadow:0 26px 60px -34px color-mix(in srgb, var(--sport) 55%, black); }
.game.is-full{ opacity:.9; }

.game .top{ display:flex; align-items:flex-start; justify-content:space-between; gap:16px; position:relative; }
.game .sport{
  font-family:var(--display); font-weight:800; font-size:22px; letter-spacing:-.02em;
  color:var(--sport); filter:brightness(1.15);
}
.game .where{ font-size:13px; color:var(--muted); margin-top:4px; line-height:1.5; }
.game .when{ text-align:right; flex-shrink:0; }
.game .when .d{ font-size:12px; color:var(--muted); text-transform:uppercase; letter-spacing:.08em; }
.game .when .t{ font-family:var(--mono); font-weight:700; font-size:22px; color:var(--text); letter-spacing:-.01em; }

.meta{ display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin:16px 0; position:relative; }
.stat{
  display:inline-flex; align-items:center; gap:7px; font-size:12px; color:var(--muted);
  background:var(--surface-2); border:1px solid var(--line); border-radius:9px; padding:6px 11px;
}
.stat b{ font-family:var(--mono); font-weight:700; font-size:14px; color:var(--text); }
.full-tag{
  font-family:var(--mono); font-weight:700; font-size:11px; letter-spacing:.14em; text-transform:uppercase;
  color:var(--ok); background:rgba(52,211,153,.12); border:1px solid rgba(52,211,153,.4);
  padding:6px 12px; border-radius:9px;
}

.notes{
  font-size:13.5px; color:var(--muted); line-height:1.55; margin:0 0 16px;
  padding:12px 14px; background:var(--surface-2); border:1px solid var(--line);
  border-left:2px solid var(--sport); border-radius:10px;
}

.roster{ display:flex; flex-wrap:wrap; gap:8px; margin-bottom:18px; }
.pill{
  font-size:12px; color:var(--muted); background:var(--surface-2);
  border:1px solid var(--line); border-radius:999px; padding:6px 12px;
}
.pill.host{ color:var(--text); border-color:var(--line-2);
  background:linear-gradient(180deg, rgba(124,108,255,.14), transparent); }
.pill.me{ color:var(--brand-2); border-color:var(--brand); background:rgba(124,108,255,.12); }

.controls{ display:flex; flex-wrap:wrap; align-items:center; gap:12px; }
.ctl-label{ font-size:12.5px; color:var(--muted); font-weight:600; }

/* ---------- Join box ---------- */
.join{ margin-top:16px; padding-top:18px; border-top:1px dashed var(--line-2); }
.join-actions{ display:flex; gap:10px; margin-top:16px; }

/* ---------- Notify ---------- */
.notify .head{ display:flex; align-items:center; gap:12px; margin-bottom:6px; }
.notify .bell{ font-size:22px; filter:drop-shadow(0 0 8px rgba(124,108,255,.5)); }
.notify h2{ font-family:var(--display); font-weight:700; font-size:20px; margin:0; letter-spacing:-.01em; }
.notify .hint{ color:var(--muted); font-size:14px; line-height:1.55; margin:0 0 22px; }
.pick-head{ display:flex; align-items:baseline; justify-content:space-between; margin-top:18px; }
.pick-head .note{ font-size:12px; color:var(--muted-2); }
.pick-head .count{ font-family:var(--mono); font-size:12px; color:var(--brand-2); }

.checkgrid{ display:grid; grid-template-columns:1fr 1fr; gap:10px; margin:12px 0 6px; }
.checkitem{
  position:relative; display:flex; align-items:center; gap:10px; text-align:left;
  font-family:var(--body); font-size:14px; font-weight:600; color:var(--muted); cursor:pointer;
  background:var(--surface-2); border:1px solid var(--line-2); border-radius:12px; padding:12px 14px;
  transition:border-color .15s, color .15s, background .15s;
}
.checkitem:hover{ color:var(--text); border-color:var(--line-2); }
.checkitem .box{
  width:20px; height:20px; flex-shrink:0; border-radius:6px; border:1.5px solid var(--line-2);
  display:grid; place-items:center; font-size:12px; color:var(--brand-ink); transition:all .15s;
}
.checkitem.on{ color:var(--text); border-color:var(--sport, var(--brand));
  background:color-mix(in srgb, var(--sport, var(--brand)) 12%, var(--surface-2)); }
.checkitem.on .box{ background:var(--sport, var(--brand)); border-color:var(--sport, var(--brand)); }
.checkitem .sportdot{ width:9px; height:9px; border-radius:50%; margin-left:auto; box-shadow:0 0 8px currentColor; }
.checkitem.all{ grid-column:1 / -1; justify-content:flex-start; }
.checkitem.all.on{ border-color:var(--brand); background:rgba(124,108,255,.12); }
.checkitem.all.on .box{ background:var(--brand); border-color:var(--brand); }

/* ---------- Footer ---------- */
footer{
  border-top:1px solid var(--line); margin-top:20px; padding:28px 0 40px;
  text-align:center; color:var(--muted); font-size:13px;
  width:min(760px,92vw); margin-inline:auto;
}
.fl{ display:flex; align-items:center; justify-content:center; gap:9px; margin-bottom:10px;
  font-family:var(--display); font-weight:700; color:var(--text); }
.fl .logo-mark{ width:26px; height:26px; }

/* ---------- Focus + motion ---------- */
:focus-visible{ outline:2px solid var(--brand-2); outline-offset:2px; }
@media (prefers-reduced-motion: reduce){ *{ transition:none !important; } }

/* ---------- Responsive ---------- */
@media (max-width:560px){
  .grid, .checkgrid{ grid-template-columns:1fr; }
  .game .top{ flex-direction:column; }
  .game .when{ text-align:left; }
  .inst{ display:none; }
}
`;