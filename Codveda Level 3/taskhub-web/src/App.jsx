import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

const API = import.meta.env.VITE_API;

export default function App() {
  const [ink, setInk] = useState("");
  const [board, setBoard] = useState([]);
  const [mode, setMode] = useState("all");
  const [editId, setEditId] = useState(null);
  const [editInk, setEditInk] = useState("");

  async function pull() {
    const res = await axios.get(`${API}/tasks`);
    setBoard(res.data);
  }

  useEffect(() => { pull(); }, []);

  const shown = useMemo(() => {
    if (mode === "active") return board.filter(t => !t.done);
    if (mode === "done") return board.filter(t => t.done);
    return board;
  }, [board, mode]);

  const total = board.length;
  const doneCount = board.filter(t => t.done).length;
  const left = total - doneCount;

  async function addOne(e) {
    e.preventDefault();
    const text = ink.trim();
    if (text.length < 2) return;
    await axios.post(`${API}/tasks`, { text });
    setInk("");
    pull();
  }

  async function flip(id, done) {
    await axios.put(`${API}/tasks/${id}`, { done });
    pull();
  }

  function startEdit(t) {
    setEditId(t._id);
    setEditInk(t.text);
  }

  async function saveEdit(id) {
    const text = editInk.trim();
    if (text.length < 2) return;
    await axios.put(`${API}/tasks/${id}`, { text });
    setEditId(null);
    setEditInk("");
    pull();
  }

  async function kill(id) {
    await axios.delete(`${API}/tasks/${id}`);
    pull();
  }

  return (
    <div className="wrap">
      <header className="top">
        <div>
          <h1>TaskHub</h1>
          <p className="sub">React frontend connected to Express + MongoDB</p>
        </div>
        <div className="stats">
          <div>Total: <b>{total}</b></div>
          <div>Done: <b>{doneCount}</b></div>
          <div>Left: <b>{left}</b></div>
        </div>
      </header>

      <main className="card">
        <form onSubmit={addOne} className="bar">
          <input
            value={ink}
            onChange={(e) => setInk(e.target.value)}
            placeholder="Add a task (min 2 chars)"
          />
          <button>Add</button>
        </form>

        <div className="filters">
          <button className={mode === "all" ? "on" : ""} onClick={() => setMode("all")} type="button">All</button>
          <button className={mode === "active" ? "on" : ""} onClick={() => setMode("active")} type="button">Active</button>
          <button className={mode === "done" ? "on" : ""} onClick={() => setMode("done")} type="button">Completed</button>
        </div>

        <ul className="list">
          {shown.map(t => (
            <li key={t._id} className={t.done ? "row done" : "row"}>
              <input
                type="checkbox"
                checked={t.done}
                onChange={(e) => flip(t._id, e.target.checked)}
              />

              {editId === t._id ? (
                <input
                  className="edit"
                  value={editInk}
                  onChange={(e) => setEditInk(e.target.value)}
                />
              ) : (
                <span className="txt">{t.text}</span>
              )}

              <div className="acts">
                {editId === t._id ? (
                  <>
                    <button type="button" onClick={() => saveEdit(t._id)}>Save</button>
                    <button type="button" onClick={() => { setEditId(null); setEditInk(""); }}>Cancel</button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => startEdit(t)}>Edit</button>
                    <button type="button" onClick={() => kill(t._id)}>Delete</button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
