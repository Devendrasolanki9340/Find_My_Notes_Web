import express from 'express';
import cors from 'cors';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import sqlite3 from 'sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'find_my_notes_jit_borawan_secret_2026';

const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadDir));

// Initialize SQLite Database
const db = new sqlite3.Database(path.join(__dirname, 'find_my_notes.db'));
const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
db.exec(schemaSql);

// Multer Configuration for PDF Validation (Max 10MB)
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are allowed.'));
  }
});

// Auth Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Authentication token required.' });
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
    req.user = user;
    next();
  });
}

// Register Endpoint
app.post('/api/auth/register', async (req, res) => {
  const { full_name, email, password, enrollment_no, branch, semester } = req.body;
  if (!full_name || !email || !password) {
    return res.status(400).json({ error: 'Full name, email, and password are required.' });
  }
  const hash = await bcrypt.hash(password, 10);
  db.run(
    `INSERT INTO users (full_name, email, password_hash, enrollment_no, branch, semester) VALUES (?, ?, ?, ?, ?, ?)`,
    [full_name, email.toLowerCase(), hash, enrollment_no || '', branch || 'IT', semester || 1],
    function (err) {
      if (err) return res.status(400).json({ error: 'Email already registered or invalid input.' });
      const token = jwt.sign({ user_id: this.lastID, email, role: 'STUDENT', full_name }, JWT_SECRET, { expiresIn: '24h' });
      res.status(201).json({ token, user: { user_id: this.lastID, full_name, email, role: 'STUDENT', branch, semester } });
    }
  );
});

// Login Endpoint
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  db.get(`SELECT * FROM users WHERE email = ?`, [email?.toLowerCase()], async (err, user) => {
    if (err || !user) return res.status(401).json({ error: 'Invalid email or password.' });
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ error: 'Invalid email or password.' });
    const token = jwt.sign({ user_id: user.user_id, email: user.email, role: user.role, full_name: user.full_name }, JWT_SECRET, { expiresIn: '24h' });
    res.json({
      token,
      user: { user_id: user.user_id, full_name: user.full_name, email: user.email, role: user.role, branch: user.branch, semester: user.semester }
    });
  });
});

// List & Search Notes
app.get('/api/notes', (req, res) => {
  const { branch, semester, subject, category, unit, q } = req.query;
  let sql = `SELECT n.*, u.full_name AS uploader_name FROM notes n JOIN users u ON n.uploaded_by = u.user_id WHERE n.status = 'APPROVED'`;
  const params = [];

  if (branch) { sql += ` AND n.branch = ?`; params.push(branch); }
  if (semester) { sql += ` AND n.semester = ?`; params.push(Number(semester)); }
  if (subject) { sql += ` AND n.subject = ?`; params.push(subject); }
  if (category) { sql += ` AND n.category = ?`; params.push(category); }
  if (unit) { sql += ` AND n.unit_no = ?`; params.push(Number(unit)); }
  if (q) {
    sql += ` AND (n.title LIKE ? OR n.subject LIKE ? OR n.keywords LIKE ?)`;
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  sql += ` ORDER BY n.created_at DESC`;

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Upload PDF Note
app.post('/api/notes', authenticateToken, upload.single('pdf'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'PDF file is required.' });
  const { title, branch, semester, subject, unit_no, category, keywords } = req.body;
  db.run(
    `INSERT INTO notes (title, branch, semester, subject, unit_no, category, keywords, file_name, file_path, file_size_bytes, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [title, branch, Number(semester), subject, Number(unit_no), category, keywords || '', req.file.originalname, `/uploads/${req.file.filename}`, req.file.size, req.user.user_id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ note_id: this.lastID, message: 'Note uploaded successfully.' });
    }
  );
});

// Delete Note
app.delete('/api/notes/:id', authenticateToken, (req, res) => {
  db.get(`SELECT * FROM notes WHERE note_id = ?`, [req.params.id], (err, note) => {
    if (err || !note) return res.status(404).json({ error: 'Note not found.' });
    if (note.uploaded_by !== req.user.user_id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Unauthorized action.' });
    }
    const fullFile = path.join(__dirname, note.file_path);
    if (fs.existsSync(fullFile)) fs.unlinkSync(fullFile);
    db.run(`DELETE FROM notes WHERE note_id = ?`, [req.params.id], () => {
      res.json({ message: 'Note deleted.' });
    });
  });
});

app.listen(PORT, () => {
  console.log(`Find My Notes Backend running at http://localhost:${PORT}`);
});
