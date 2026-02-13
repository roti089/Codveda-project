import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

const API = import.meta.env.VITE_API;

const vault = {
  get: () => localStorage.getItem("slate_token"),
  set: (t) => localStorage.setItem("slate_token", t),
  drop: () => localStorage.removeItem("slate_token"),
};

export default function App() {
  const [token, setToken] = useState(vault.get());
  const [pane, setPane] = useState("login"); 
  const [msg, setMsg] = useState("");

  const [name, setName] = useState("");
  const [mail, setMail] = useState("");
  const [pass, setPass] = useState("");

  const [ink, setInk] = useState("");
  const [tag, setTag] = useState("General");
  const [prio, setPrio] = useState("Mid");

  const [board, setBoard] = useState([]);
  const [mode, setMode] = useState("all"); 
  const [q, setQ] = useState("");

  const api = useMemo(() => {
    const inst = axios.create({ baseURL: API });
    const t = vault.get();
    if (t) inst.defaults.headers.common.Authorization = `Bearer ${t}`;
    return inst;
  }, [token]);

  async function pull() {
    const res = await api.get("/notes");
    setBoard(res.data);
  }

  useEffect(() => {
    if (token) pull();
  }, [token]);

  const shown = useMemo(() => {
    let x = board;

    if (mode === "live") x = x.filter(n => !n.done);
    if (mode === "done") x = x.filter(n => n.done);

    const k = q.trim().toLowerCase();
    if (k) x = x.filter(n =>
      n.text.toLowerCase().includes(k) ||
      (n.tag || "").toLowerCase().includes(k) ||
      (n.priority || "").toLowerCase().includes(k)
    );

    return x;
  }, [board, mode, q]);

  const total = board.length;
  const doneCount = board.filter(n => n.done).length;
  const left = total - doneCount;

  async function doRegister(e) {
    e.preventDefault();
    setMsg("");
    try {
      await axios.post(`${API}/auth/register`, { name, email: mail, password: pass });
      setPane("login");
      setMsg("Registered. Now login.");
    } catch (err) {
      setMsg(err?.response?.data?.message || "Register failed.");
    }
  }

  async function doLogin(e) {
    e.preventDefault();
    setMsg("");
    try {
      const res = await axios.post(`${API}/auth/login`, { email: mail, password: pass });
      vault.set(res.data.token);
      setToken(res.data.token);
    } catch (err) {
      setMsg(err?.response?.data?.message || "Login failed.");
    }
  }

  function logout() {
    vault.drop();
    setToken(null);
    setBoard([]);
    setInk("");
    setQ("");
    setMode("all");
    setMsg("");
  }

  async function addNote(e) {
    e.preventDefault();
    const text = ink.trim();
    if (text.length < 2) return;

    await api.post("/notes", { text, tag, priority: prio });
    setInk("");
    pull();
  }

  async function flip(id, done) {
    await api.put(`/notes/${id}`, { done });
    pull();
  }

  async function kill(id) {
    await api.delete(`/notes/${id}`);
    pull();
  }

  async function clearDone() {
    await api.delete("/notes");
    pull();
  }

  if (!token) {
    return (
      <div className="wrap">
        <header className="top">
          <div>
            <h1>SlateHub</h1>
            <p className="sub">Notes + Priority + Tags (JWT Auth + CRUD)</p>
          </div>
        </header>

        <main className="card">
          <div className="filters">
            <button className={pane === "login" ? "on" : ""} onClick={() => setPane("login")} type="button">Login</button>
            <button className={pane === "register" ? "on" : ""} onClick={() => setPane("register")} type="button">Register</button>
          </div>

          {pane === "register" ? (
            <form onSubmit={doRegister} className="bar">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name (2+ chars)" />
              <input value={mail} onChange={(e) => setMail(e.target.value)} placeholder="Email" />
              <input value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Password (6+ chars)" type="password" />
              <button>Create</button>
            </form>
          ) : (
            <form onSubmit={doLogin} className="bar">
              <input value={mail} onChange={(e) => setMail(e.target.value)} placeholder="Email" />
              <input value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Password" type="password" />
              <button>Login</button>
            </form>
          )}

          {msg ? <p className="sub" style={{ marginTop: 12 }}>{msg}</p> : null}
        </main>
      </div>
    );
  }

  return (
    <div className="wrap">
      <header className="top">
        <div>
          <h1>SlateHub</h1>
          <p className="sub">Your notes, your flow.</p>
        </div>

        <div className="stats">
          <div>Total: <b>{total}</b></div>
          <div>Done: <b>{doneCount}</b></div>
          <div>Left: <b>{left}</b></div>
          <button onClick={logout} type="button" style={{ marginTop: 10 }}>Logout</button>
        </div>
      </header>

      <main className="card">
        <form onSubmit={addNote} className="bar">
          <input value={ink} onChange={(e) => setInk(e.target.value)} placeholder="Add a note (2+ chars)" />

          <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Tag (e.g. School)" style={{ maxWidth: 220 }} />

          <select value={prio} onChange={(e) => setPrio(e.target.value)} style={{ padding: 12, borderRadius: 12, border: "1px solid #d8d8d8" }}>
            <option>Low</option>
            <option>Mid</option>
            <option>High</option>
          </select>

          <button>Add</button>
        </form>

        <div className="filters" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className={mode === "all" ? "on" : ""} onClick={() => setMode("all")} type="button">All</button>
            <button className={mode === "live" ? "on" : ""} onClick={() => setMode("live")} type="button">Active</button>
            <button className={mode === "done" ? "on" : ""} onClick={() => setMode("done")} type="button">Completed</button>
            <button onClick={clearDone} type="button">Clear completed</button>
          </div>

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search (text/tag/priority)"
            style={{ padding: 10, borderRadius: 999, border: "1px solid #e8e8e8", minWidth: 240 }}
          />
        </div>

        <ul className="list">
          {shown.map(n => (
            <li key={n._id} className={n.done ? "row done" : "row"}>
              <input type="checkbox" checked={n.done} onChange={(e) => flip(n._id, e.target.checked)} />
              <span className="txt">
                {n.text} <span style={{ color: "#777", fontWeight: 500 }}>• {n.tag} • {n.priority}</span>
              </span>
              <div className="acts">
                <button type="button" onClick={() => kill(n._id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
