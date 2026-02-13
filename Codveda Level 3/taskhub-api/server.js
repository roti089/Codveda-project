const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect("mongodb://127.0.0.1:27017/slatehub")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error("Mongo error:", err));

const User = mongoose.model("User", new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passHash: { type: String, required: true }
  },
  { timestamps: true }
));

const Note = mongoose.model("Note", new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true, minlength: 2 },
    done: { type: Boolean, default: false },
    tag: { type: String, default: "General", trim: true },
    priority: { type: String, enum: ["Low", "Mid", "High"], default: "Mid" },
    ownerId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" }
  },
  { timestamps: true }
));

function guard(req, res, next) {
  const h = req.headers.authorization;
  if (!h || !h.startsWith("Bearer ")) return res.status(401).json({ message: "Missing token." });

  try {
    const token = h.split(" ")[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET); 
    next();
  } catch {
    return res.status(401).json({ message: "Token invalid/expired." });
  }
}


app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || name.trim().length < 2) return res.status(400).json({ message: "Name must be 2+ characters." });
  if (!email || !email.includes("@")) return res.status(400).json({ message: "Email looks invalid." });
  if (!password || password.length < 6) return res.status(400).json({ message: "Password must be 6+ characters." });

  const exists = await User.findOne({ email: email.toLowerCase().trim() });
  if (exists) return res.status(409).json({ message: "Email already registered." });

  const passHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    passHash
  });

  res.status(201).json({ message: "Registered", userId: user._id });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) return res.status(400).json({ message: "Email and password required." });

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) return res.status(401).json({ message: "Invalid login." });

  const ok = await bcrypt.compare(password, user.passHash);
  if (!ok) return res.status(401).json({ message: "Invalid login." });

  const token = jwt.sign(
    { id: user._id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "2h" }
  );

  res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
});


app.get("/api/notes", guard, async (req, res) => {
  const notes = await Note.find({ ownerId: req.user.id }).sort({ createdAt: -1 });
  res.json(notes);
});

app.post("/api/notes", guard, async (req, res) => {
  const { text, tag, priority } = req.body;

  if (!text || text.trim().length < 2) {
    return res.status(400).json({ message: "Note text must be 2+ characters." });
  }

  const note = await Note.create({
    text: text.trim(),
    tag: (tag || "General").trim(),
    priority: ["Low", "Mid", "High"].includes(priority) ? priority : "Mid",
    ownerId: req.user.id
  });

  res.status(201).json(note);
});

app.put("/api/notes/:id", guard, async (req, res) => {
  const update = {};

  if (typeof req.body.text === "string") {
    const t = req.body.text.trim();
    if (t.length < 2) return res.status(400).json({ message: "Text must be 2+ characters." });
    update.text = t;
  }
  if (typeof req.body.done === "boolean") update.done = req.body.done;
  if (typeof req.body.tag === "string") update.tag = req.body.tag.trim() || "General";
  if (typeof req.body.priority === "string" && ["Low", "Mid", "High"].includes(req.body.priority)) {
    update.priority = req.body.priority;
  }

  const note = await Note.findOneAndUpdate(
    { _id: req.params.id, ownerId: req.user.id },
    update,
    { new: true }
  );

  if (!note) return res.status(404).json({ message: "Note not found." });
  res.json(note);
});

app.delete("/api/notes/:id", guard, async (req, res) => {
  const note = await Note.findOneAndDelete({ _id: req.params.id, ownerId: req.user.id });
  if (!note) return res.status(404).json({ message: "Note not found." });
  res.json({ message: "Deleted" });
});


app.delete("/api/notes", guard, async (req, res) => {
  const result = await Note.deleteMany({ ownerId: req.user.id, done: true });
  res.json({ message: "Cleared completed", deleted: result.deletedCount });
});

app.listen(5000, () => console.log("API running on http://localhost:5000"));
