import { useEffect, useState } from "react";

// Where the backend lives. In production, set VITE_API_URL in Vercel to your
// Render URL (e.g. https://playkgp-api.onrender.com). Falls back to localhost.
const API = import.meta.env.VITE_API_URL || "http://localhost:3001";
const LOGO = "/iitkgp-logo.png";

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

export default function App() {
  return (
    <>
      <TopBar />
      <Hero />
      <div className="wrap">
        <HowItWorks />
        <NotifySection />
        <MainSection />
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

function Hero() {
  return (
    <header className="hero">
      <img className="watermark" src={LOGO} alt="" aria-hidden="true" />
      <div className="wrap hero-grid">
        <div>
          <p className="eyebrow">Sports at IIT Kharagpur</p>
          <h1>Find people to play with — <em>in minutes.</em></h1>
          <p className="lead">
            Post a game at any hall ground, say how many players you need, and
            students who follow that sport get an email right away. No account,
            no group-chat spamming. Just show up and play.
          </p>
          <div className="hero-cta">
            <a className="btn" href="#play">Host or join a game</a>
            <a className="btn light" href="#notify">Get game alerts</a>
          </div>
        </div>
        <div className="hero-badge">
          <img src={LOGO} alt="IIT Kharagpur logo" />
        </div>
      </div>
    </header>
  );
}

function HowItWorks() {
  const steps = [
    { n: "1", h: "Post or follow", p: "Host a game in a few taps, or add your email and pick the sports you care about." },
    { n: "2", h: "Everyone hears", p: "The moment a game is posted, everyone following that sport gets an email with the ground, time and slots left." },
    { n: "3", h: "Join & play", p: "Tap “I’m in” with your name, hall and year. When enough people join, the game is on." },
  ];
  return (
    <section className="how">
      {steps.map((s) => (
        <div className="step" key={s.n}>
          <div className="n">{s.n}</div>
          <h3>{s.h}</h3>
          <p>{s.p}</p>
        </div>
      ))}
    </section>
  );
}

/* -------------------- Notifications -------------------- */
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
        headers: { "Content-Type": "application/json" },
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
          Add your email and choose the sports you want alerts for. Whenever
          someone hosts one of them, we'll email you the ground, time and how
          many players are needed &mdash; so you can join before it fills up. It's
          optional and you never need an account.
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

/* -------------------- Host / Browse tabs -------------------- */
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
        <BrowseGames games={games} loading={loading} onJoined={loadGames} />
      )}
    </section>
  );
}

function HostForm({ onCreated }) {
  const [f, setF] = useState({
    hostName: "", hostHall: "", hostYear: "", sport: "", hall: "",
    playersNeeded: "", gameDate: "", gameTime: "", notes: "",
  });
  const [state, setState] = useState({ msg: "", type: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit() {
    setBusy(true);
    setState({ msg: "", type: "" });
    try {
      const r = await fetch(`${API}/api/games`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Failed");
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
          <label>Players needed</label>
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

function BrowseGames({ games, loading, onJoined }) {
  if (loading) return <div className="card empty">Loading games…</div>;
  if (games.length === 0)
    return (
      <div className="card empty">
        No games yet. Switch to <b>Host a game</b> and set one up &mdash; everyone
        following that sport gets an email right away.
      </div>
    );
  return (
    <div className="games">
      {games.map((g) => <GameCard key={g.id} g={g} onJoined={onJoined} />)}
    </div>
  );
}

function GameCard({ g, onJoined }) {
  const [open, setOpen] = useState(false);
  const date = new Date(g.game_date).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short",
  });
  const joined = g.players?.length || 0;

  return (
    <div className="game" style={{ "--sport": sportColor(g.sport) }}>
      <div className="top">
        <div>
          <div className="sport">{g.sport}</div>
          <div className="where">at {g.hall} ground · hosted by {g.host_name} ({g.host_hall}, {g.host_year})</div>
        </div>
        <div className="when">
          <div className="d">{date}</div>
          <div className="t">{g.game_time}</div>
        </div>
      </div>

      <div className="meta">
        <span className="stat">Players needed <b>{g.players_needed}</b></span>
        <span className="stat">Joined so far <b>{joined}</b></span>
      </div>

      {g.notes && <div className="notes">{g.notes}</div>}

      {joined > 0 && (
        <div className="roster">
          {g.players.map((p) => (
            <span className="pill" key={p.id}>{p.name} · {p.hall} · {p.year}</span>
          ))}
        </div>
      )}

      {open ? (
        <JoinBox game={g} onDone={() => { setOpen(false); onJoined(); }} onCancel={() => setOpen(false)} />
      ) : (
        <button className="btn small" onClick={() => setOpen(true)}>I'm in</button>
      )}
    </div>
  );
}

function JoinBox({ game, onDone, onCancel }) {
  const [f, setF] = useState({ name: "", hall: "", year: "", email: "" });
  const [state, setState] = useState({ msg: "", type: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit() {
    if (!f.name || !f.hall || !f.year)
      return setState({ msg: "Name, hall and year are needed.", type: "err" });
    setBusy(true);
    setState({ msg: "", type: "" });
    try {
      const r = await fetch(`${API}/api/games/${game.id}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Failed");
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
