import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen, Search, Upload, Bookmark, Shield, LogOut, User, FileText,
  Download, Eye, Trash2, CheckCircle, XCircle, Plus, Filter, ChevronRight,
  FolderOpen, GraduationCap, AlertCircle, X, Edit3
} from 'lucide-react';

// --- IndexedDB Helper for Genuine Binary PDF Storage ---
const DB_NAME = 'FindMyNotesDB';
const STORE_NAME = 'pdfBlobs';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function savePdfBlob(id, blob) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getPdfBlob(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function deletePdfBlob(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// --- Valid On-the-Fly Binary PDF Generator for Demo Notes ---
function generateValidPdfBlob(title, subject, branch, semester, unit, category, uploader) {
  const lines = [
    `FIND MY NOTES - RGPV B.TECH ACADEMIC RESOURCE [DEMO DATA]`,
    `Title: ${title}`,
    `Branch: ${branch} | Semester: ${semester} | Unit: ${unit}`,
    `Subject: ${subject} | Category: ${category}`,
    `Uploaded By: ${uploader}`,
    `------------------------------------------------------------`,
    `1. Core Overview:`,
    `This study note summarizes key concepts, definitions, and`,
    `examination topics aligned with the RGPV syllabus for`,
    `${subject} (Unit ${unit}).`,
    `2. Key Revision Points:`,
    `- Understand fundamental definitions, block diagrams, and theorems.`,
    `- Practice previous year university questions (PYQs) for this unit.`,
    `- Verify derivations and numerical problem-solving steps.`
  ];
  const escapePdfText = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  let contentStream = 'BT\n/F1 12 Tf\n50 760 Td\n16 TL\n';
  lines.forEach((line, i) => {
    contentStream += i === 0 ? `(${escapePdfText(line)}) Tj\n` : `T* (${escapePdfText(line)}) Tj\n`;
  });
  contentStream += 'ET';

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj',
    `4 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj'
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + '\n';
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}

const BRANCHES = ['IT', 'CSE', 'ECE', 'ME', 'CE','ALML'];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const CATEGORIES = ['Handwritten Notes', 'Faculty Notes', 'University Notes', 'PYQs'];

const SUBJECTS_BY_BRANCH = {
  IT: ['Data Structures & Algorithms', 'Database Management Systems', 'Operating Systems', 'Computer Networks', 'Object Oriented Programming', 'Discrete Structures'],
  CSE: ['Design & Analysis of Algorithms', 'Compiler Design', 'Theory of Computation', 'Machine Learning', 'Software Engineering'],
  ECE: ['Digital Electronics', 'Signals & Systems', 'Analog Communication', 'Microprocessors'],
  ME: ['Thermodynamics', 'Fluid Mechanics', 'Strength of Materials', 'Manufacturing Processes'],
  CE: ['Structural Analysis', 'Geotechnical Engineering', 'Surveying', 'Environmental Engineering']
};

const DEMO_USERS = [
  { id: 'u-demo-student', name: 'Demo Student (JIT IT)', email: 'student@jit.edu.in', password: 'password123', role: 'STUDENT', branch: 'IT', semester: 5, enrollmentNo: '0822IT241001' },
  { id: 'u-demo-admin', name: 'Demo Faculty Admin', email: 'admin@jit.edu.in', password: 'admin123', role: 'ADMIN', branch: 'IT', semester: 0, enrollmentNo: 'FAC-JIT-01' }
];

const INITIAL_DEMO_NOTES = [
  { id: 'note-1', title: '[DEMO DATA] Trees, Graphs & Hashing Complete Notes', branch: 'IT', semester: 3, subject: 'Data Structures & Algorithms', unit: 3, category: 'Handwritten Notes', keywords: 'bst, avl, bfs, dfs, hashing', fileName: 'DSA_Unit3_Handwritten.pdf', fileSize: 245000, status: 'APPROVED', uploaderId: 'u-demo-student', uploaderName: 'Demo Student (JIT IT)', createdAt: '2026-10-12' },
  { id: 'note-2', title: '[DEMO DATA] Normalization & Relational Algebra Lecture Notes', branch: 'IT', semester: 4, subject: 'Database Management Systems', unit: 2, category: 'Faculty Notes', keywords: '1nf, 2nf, 3nf, bcnf, sql', fileName: 'DBMS_Unit2_Faculty.pdf', fileSize: 312000, status: 'APPROVED', uploaderId: 'u-demo-admin', uploaderName: 'Demo Faculty Admin', createdAt: '2026-10-15' },
  { id: 'note-3', title: '[DEMO DATA] CPU Scheduling & Deadlocks Unit Notes', branch: 'IT', semester: 4, subject: 'Operating Systems', unit: 2, category: 'University Notes', keywords: 'round robin, bankers algorithm, semaphore', fileName: 'OS_Unit2_RGPV.pdf', fileSize: 198000, status: 'APPROVED', uploaderId: 'u-demo-student', uploaderName: 'Demo Student (JIT IT)', createdAt: '2026-10-18' },
  { id: 'note-4', title: '[DEMO DATA] OSI Model, TCP/IP & Subnetting Guide', branch: 'IT', semester: 5, subject: 'Computer Networks', unit: 1, category: 'Handwritten Notes', keywords: 'osi, tcp, udp, ipv4, routing', fileName: 'CN_Unit1_Notes.pdf', fileSize: 278000, status: 'APPROVED', uploaderId: 'u-demo-student', uploaderName: 'Demo Student (JIT IT)', createdAt: '2026-10-20' },
  { id: 'note-5', title: '[DEMO DATA] RGPV End-Sem Previous Year Question Papers (2022-2025)', branch: 'IT', semester: 5, subject: 'Computer Networks', unit: 5, category: 'PYQs', keywords: 'pyq, exam papers, important questions', fileName: 'CN_RGPV_PYQs.pdf', fileSize: 410000, status: 'APPROVED', uploaderId: 'u-demo-admin', uploaderName: 'Demo Faculty Admin', createdAt: '2026-10-22' },
  { id: 'note-6', title: '[DEMO DATA] Dynamic Programming & Greedy Algorithms', branch: 'CSE', semester: 4, subject: 'Design & Analysis of Algorithms', unit: 4, category: 'Faculty Notes', keywords: 'knapsack, dijkstra, lcs, dp', fileName: 'DAA_Unit4.pdf', fileSize: 290000, status: 'PENDING', uploaderId: 'u-demo-student', uploaderName: 'Demo Student (JIT IT)', createdAt: '2026-11-01' }
];

export default function App() {
  const [users, setUsers] = useState(() => {
    const saved = localStorage.getItem('fmn_users');
    return saved ? JSON.parse(saved) : DEMO_USERS;
  });
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('fmn_session');
    return saved ? JSON.parse(saved) : null;
  });
  const [notes, setNotes] = useState(() => {
    const saved = localStorage.getItem('fmn_notes');
    return saved ? JSON.parse(saved) : INITIAL_DEMO_NOTES;
  });
  const [bookmarks, setBookmarks] = useState(() => {
    const saved = localStorage.getItem('fmn_bookmarks');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeTab, setActiveTab] = useState('browse');
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '', branch: 'IT', semester: 5, enrollmentNo: '' });
  const [authError, setAuthError] = useState('');

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('ALL');
  const [selectedSem, setSelectedSem] = useState('ALL');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedUnit, setSelectedUnit] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  // Upload Form
  const [uploadForm, setUploadForm] = useState({
    title: '', branch: 'IT', semester: 5, subject: 'Computer Networks', unit: 1, category: 'Handwritten Notes', keywords: '', file: null
  });
  const [uploadStatus, setUploadStatus] = useState({ type: '', msg: '' });

  // Edit Modal
  const [editingNote, setEditingNote] = useState(null);

  // PDF Preview Modal
  const [previewNote, setPreviewNote] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => { localStorage.setItem('fmn_users', JSON.stringify(users)); }, [users]);
  useEffect(() => { localStorage.setItem('fmn_notes', JSON.stringify(notes)); }, [notes]);
  useEffect(() => { localStorage.setItem('fmn_bookmarks', JSON.stringify(bookmarks)); }, [bookmarks]);
  useEffect(() => {
    if (currentUser) localStorage.setItem('fmn_session', JSON.stringify(currentUser));
    else localStorage.removeItem('fmn_session');
  }, [currentUser]);

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    if (authMode === 'login') {
      const found = users.find(u => u.email.toLowerCase() === authForm.email.toLowerCase() && u.password === authForm.password);
      if (!found) {
        setAuthError('Invalid email or password.');
        return;
      }
      setCurrentUser(found);
    } else {
      if (!authForm.name.trim() || !authForm.email.trim() || authForm.password.length < 6) {
        setAuthError('Please enter your full name, valid email, and a password (min 6 chars).');
        return;
      }
      if (users.some(u => u.email.toLowerCase() === authForm.email.toLowerCase())) {
        setAuthError('An account with this email already exists.');
        return;
      }
      const newUser = {
        id: 'u-' + Date.now(),
        name: authForm.name.trim(),
        email: authForm.email.trim(),
        password: authForm.password,
        role: 'STUDENT',
        branch: authForm.branch,
        semester: Number(authForm.semester),
        enrollmentNo: authForm.enrollmentNo.trim() || 'N/A'
      };
      setUsers([...users, newUser]);
      setCurrentUser(newUser);
    }
  };

  const getOrGenerateNoteBlob = async (note) => {
    const existing = await getPdfBlob(note.id);
    if (existing) return existing;
    const generated = generateValidPdfBlob(note.title, note.subject, note.branch, note.semester, note.unit, note.category, note.uploaderName);
    await savePdfBlob(note.id, generated);
    return generated;
  };

  const handlePreview = async (note) => {
    const blob = await getOrGenerateNoteBlob(note);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    setPreviewNote(note);
  };

  const handleDownload = async (note) => {
    const blob = await getOrGenerateNoteBlob(note);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = note.fileName || `${note.title}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploadStatus({ type: '', msg: '' });
    const file = uploadForm.file;
    if (!uploadForm.title.trim()) {
      setUploadStatus({ type: 'error', msg: 'Please enter a descriptive note title.' });
      return;
    }
    if (!file || file.type !== 'application/pdf') {
      setUploadStatus({ type: 'error', msg: 'Only valid PDF (.pdf) files are allowed.' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadStatus({ type: 'error', msg: 'Maximum allowed file size is 10 MB.' });
      return;
    }

    const newId = 'note-' + Date.now();
    await savePdfBlob(newId, file);

    const newNote = {
      id: newId,
      title: uploadForm.title.trim(),
      branch: uploadForm.branch,
      semester: Number(uploadForm.semester),
      subject: uploadForm.subject,
      unit: Number(uploadForm.unit),
      category: uploadForm.category,
      keywords: uploadForm.keywords.trim(),
      fileName: file.name,
      fileSize: file.size,
      status: 'APPROVED',
      uploaderId: currentUser.id,
      uploaderName: currentUser.name,
      createdAt: new Date().toISOString().split('T')[0]
    };

    setNotes([newNote, ...notes]);
    setUploadForm({ ...uploadForm, title: '', keywords: '', file: null });
    setUploadStatus({ type: 'success', msg: 'PDF note uploaded and published successfully!' });
  };

  const handleDeleteNote = async (noteId) => {
    await deletePdfBlob(noteId);
    setNotes(notes.filter(n => n.id !== noteId));
    setBookmarks(bookmarks.filter(b => b.noteId !== noteId));
  };

  const toggleBookmark = (noteId) => {
    if (!currentUser) return;
    const exists = bookmarks.some(b => b.userId === currentUser.id && b.noteId === noteId);
    if (exists) {
      setBookmarks(bookmarks.filter(b => !(b.userId === currentUser.id && b.noteId === noteId)));
    } else {
      setBookmarks([...bookmarks, { userId: currentUser.id, noteId }]);
    }
  };

  const filteredNotes = useMemo(() => {
    return notes
      .filter(n => {
        if (currentUser?.role !== 'ADMIN' && n.status !== 'APPROVED') return false;
        if (selectedBranch !== 'ALL' && n.branch !== selectedBranch) return false;
        if (selectedSem !== 'ALL' && n.semester !== Number(selectedSem)) return false;
        if (selectedSubject !== 'ALL' && n.subject !== selectedSubject) return false;
        if (selectedCategory !== 'ALL' && n.category !== selectedCategory) return false;
        if (selectedUnit !== 'ALL' && n.unit !== Number(selectedUnit)) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const hay = `${n.title} ${n.subject} ${n.keywords} ${n.branch} ${n.uploaderName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'unit') return a.unit - b.unit;
        return 0;
      });
  }, [notes, currentUser, selectedBranch, selectedSem, selectedSubject, selectedCategory, selectedUnit, searchQuery, sortBy]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4">
        <div className="max-w-4xl w-full bg-white rounded-2xl shadow-xl overflow-hidden grid md:grid-cols-2">
          <div className="bg-blue-700 text-white p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-2xl font-bold mb-4">
                <BookOpen className="w-8 h-8" />
                <span>Find My Notes</span>
              </div>
              <p className="text-blue-100 text-sm leading-relaxed mb-6">
                Centralized Academic Notes & PYQ Sharing Portal for B.Tech Engineering Students — Jawaharlal Institute of Technology (JIT), Borawan (RGPV Curriculum).
              </p>
              <ul className="space-y-3 text-sm text-blue-100">
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-300" /> Branch, Semester & Unit-wise Organization</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-300" /> Instant In-Browser PDF Preview & Download</li>
                <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-emerald-300" /> Verified Student & Faculty Uploads</li>
              </ul>
            </div>
            <div className="pt-6 border-t border-blue-600/60 mt-8">
              <p className="text-xs uppercase tracking-wider text-blue-200 font-semibold mb-2">Quick Evaluation Access (Demo Accounts)</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentUser(DEMO_USERS[0])}
                  className="bg-white/15 hover:bg-white/25 text-white text-xs font-medium py-2 px-3 rounded-lg transition cursor-pointer"
                >
                  Demo Student Login
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentUser(DEMO_USERS[1])}
                  className="bg-amber-400/20 hover:bg-amber-400/30 text-amber-100 border border-amber-300/30 text-xs font-medium py-2 px-3 rounded-lg transition cursor-pointer"
                >
                  Demo Admin Login
                </button>
              </div>
            </div>
          </div>

          <div className="p-8">
            <div className="flex gap-4 border-b border-slate-200 mb-6">
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setAuthError(''); }}
                className={`pb-2.5 text-sm font-semibold border-b-2 transition cursor-pointer ${authMode === 'login' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}
              >
                Student / Admin Login
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('register'); setAuthError(''); }}
                className={`pb-2.5 text-sm font-semibold border-b-2 transition cursor-pointer ${authMode === 'register' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}
              >
                New Student Registration
              </button>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={authForm.name}
                      onChange={e => setAuthForm({ ...authForm, name: e.target.value })}
                      placeholder="e.g., Krishna Sawle"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Branch</label>
                      <select
                        value={authForm.branch}
                        onChange={e => setAuthForm({ ...authForm, branch: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      >
                        {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
                      <select
                        value={authForm.semester}
                        onChange={e => setAuthForm({ ...authForm, semester: Number(e.target.value) })}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      >
                        {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">RGPV Enrollment Number</label>
                    <input
                      type="text"
                      value={authForm.enrollmentNo}
                      onChange={e => setAuthForm({ ...authForm, enrollmentNo: e.target.value })}
                      placeholder="e.g., 0822IT2410XX"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">College Email Address</label>
                <input
                  type="email"
                  required
                  value={authForm.email}
                  onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
                  placeholder="student@jit.edu.in"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={authForm.password}
                  onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm transition cursor-pointer"
              >
                {authMode === 'login' ? 'Sign In to Portal' : 'Create Student Account'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const userBookmarks = bookmarks.filter(b => b.userId === currentUser.id).map(b => b.noteId);
  const myUploads = notes.filter(n => n.uploaderId === currentUser.id);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="bg-blue-600 text-white p-2 rounded-lg">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-base leading-tight">Find My Notes</h1>
              <p className="text-[11px] text-slate-500">JIT Borawan • RGPV Study Repository</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            <button
              onClick={() => setActiveTab('browse')}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${activeTab === 'browse' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              Explore Notes
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${activeTab === 'upload' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              Upload PDF
            </button>
            <button
              onClick={() => setActiveTab('my-notes')}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${activeTab === 'my-notes' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              My Library ({myUploads.length + userBookmarks.length})
            </button>
            {currentUser.role === 'ADMIN' && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition flex items-center gap-1.5 cursor-pointer ${activeTab === 'admin' ? 'bg-amber-50 text-amber-800' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                <Shield className="w-4 h-4 text-amber-600" />
                Admin Panel
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-slate-800">{currentUser.name}</p>
              <p className="text-[11px] text-slate-500">{currentUser.role} • {currentUser.branch}</p>
            </div>
            <button
              onClick={() => setCurrentUser(null)}
              title="Logout"
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="flex md:hidden border-t border-slate-100 px-2 py-1.5 gap-1 overflow-x-auto bg-white">
          {['browse', 'upload', 'my-notes', ...(currentUser.role === 'ADMIN' ? ['admin'] : [])].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap ${activeTab === tab ? 'bg-blue-600 text-white' : 'text-slate-600'}`}
            >
              {tab.replace('-', ' ')}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1">
        {activeTab === 'browse' && (
          <div className="space-y-6">
            {/* Search & Hierarchical Filter Bar */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search by subject, topic, unit, keyword, or uploader..."
                    className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="newest">Sort: Newest First</option>
                  <option value="title">Sort: Title (A–Z)</option>
                  <option value="unit">Sort: Unit Order (1–5)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <select
                  value={selectedBranch}
                  onChange={e => { setSelectedBranch(e.target.value); setSelectedSubject('ALL'); }}
                  className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50"
                >
                  <option value="ALL">All Branches</option>
                  {BRANCHES.map(b => <option key={b} value={b}>Branch: {b}</option>)}
                </select>

                <select
                  value={selectedSem}
                  onChange={e => setSelectedSem(e.target.value)}
                  className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50"
                >
                  <option value="ALL">All Semesters</option>
                  {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>

                <select
                  value={selectedSubject}
                  onChange={e => setSelectedSubject(e.target.value)}
                  className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50"
                >
                  <option value="ALL">All Subjects</option>
                  {(selectedBranch === 'ALL' ? Object.values(SUBJECTS_BY_BRANCH).flat() : SUBJECTS_BY_BRANCH[selectedBranch] || []).map(sub => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>

                <select
                  value={selectedCategory}
                  onChange={e => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50"
                >
                  <option value="ALL">All Categories</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>

                <select
                  value={selectedUnit}
                  onChange={e => setSelectedUnit(e.target.value)}
                  className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50"
                >
                  <option value="ALL">All Units (1–5)</option>
                  {[1, 2, 3, 4, 5].map(u => <option key={u} value={u}>Unit {u}</option>)}
                </select>
              </div>
            </div>

            {/* Notes Grid */}
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-700">
                Available Study Materials ({filteredNotes.length})
              </h2>
              {(selectedBranch !== 'ALL' || selectedSem !== 'ALL' || selectedSubject !== 'ALL' || selectedCategory !== 'ALL' || selectedUnit !== 'ALL' || searchQuery) && (
                <button
                  onClick={() => {
                    setSelectedBranch('ALL'); setSelectedSem('ALL'); setSelectedSubject('ALL');
                    setSelectedCategory('ALL'); setSelectedUnit('ALL'); setSearchQuery('');
                  }}
                  className="text-xs text-blue-600 hover:underline cursor-pointer"
                >
                  Reset All Filters
                </button>
              )}
            </div>

            {filteredNotes.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
                <FolderOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-700">No matching notes found</p>
                <p className="text-xs text-slate-500 mt-1">Try clearing filters or upload a new PDF note for this subject.</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredNotes.map(note => {
                  const isBookmarked = userBookmarks.includes(note.id);
                  return (
                    <div key={note.id} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition">
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="flex flex-wrap gap-1.5">
                            <span className="px-2 py-0.5 text-[11px] font-semibold bg-blue-50 text-blue-700 rounded">
                              {note.branch} • Sem {note.semester}
                            </span>
                            <span className="px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-700 rounded">
                              Unit {note.unit}
                            </span>
                            <span className="px-2 py-0.5 text-[11px] font-medium bg-emerald-50 text-emerald-700 rounded">
                              {note.category}
                            </span>
                          </div>
                          <button
                            onClick={() => toggleBookmark(note.id)}
                            title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Note'}
                            className={`p-1.5 rounded-lg transition cursor-pointer ${isBookmarked ? 'text-amber-500 bg-amber-50' : 'text-slate-400 hover:bg-slate-100'}`}
                          >
                            <Bookmark className="w-4 h-4 fill-current" />
                          </button>
                        </div>

                        <h3 className="font-bold text-slate-900 text-sm mb-1 line-clamp-2">{note.title}</h3>
                        <p className="text-xs font-medium text-blue-600 mb-2">{note.subject}</p>
                        {note.keywords && (
                          <p className="text-[11px] text-slate-500 mb-3">Keywords: {note.keywords}</p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 space-y-3">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>By {note.uploaderName}</span>
                          <span>{(note.fileSize / 1024).toFixed(0)} KB • {note.createdAt}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handlePreview(note)}
                            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> Preview PDF
                          </button>
                          <button
                            onClick={() => handleDownload(note)}
                            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" /> Download
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'upload' && (
          <div className="max-w-2xl mx-auto bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900 text-base">Upload Academic PDF Notes</h2>
                <p className="text-xs text-slate-500">Share clean, unit-wise study notes or PYQs (PDF only, max 10 MB)</p>
              </div>
            </div>

            {uploadStatus.msg && (
              <div className={`mb-4 p-3 rounded-lg text-xs font-medium flex items-center gap-2 ${uploadStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                {uploadStatus.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{uploadStatus.msg}</span>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Note Title *</label>
                <input
                  type="text"
                  required
                  value={uploadForm.title}
                  onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })}
                  placeholder="e.g., Unit 3 - Trees & Graph Traversal Handwritten Notes"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Branch *</label>
                  <select
                    value={uploadForm.branch}
                    onChange={e => {
                      const br = e.target.value;
                      setUploadForm({ ...uploadForm, branch: br, subject: SUBJECTS_BY_BRANCH[br][0] });
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Semester *</label>
                  <select
                    value={uploadForm.semester}
                    onChange={e => setUploadForm({ ...uploadForm, semester: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unit *</label>
                  <select
                    value={uploadForm.unit}
                    onChange={e => setUploadForm({ ...uploadForm, unit: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {[1, 2, 3, 4, 5].map(u => <option key={u} value={u}>Unit {u}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
                  <select
                    value={uploadForm.subject}
                    onChange={e => setUploadForm({ ...uploadForm, subject: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {(SUBJECTS_BY_BRANCH[uploadForm.branch] || []).map(sub => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    value={uploadForm.category}
                    onChange={e => setUploadForm({ ...uploadForm, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Search Keywords (comma separated)</label>
                <input
                  type="text"
                  value={uploadForm.keywords}
                  onChange={e => setUploadForm({ ...uploadForm, keywords: e.target.value })}
                  placeholder="e.g., avl tree, hashing, rgpv unit 3"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Select PDF File (.pdf, Max 10 MB) *</label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                  onChange={e => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                  className="w-full text-xs text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm transition cursor-pointer"
              >
                Upload & Publish PDF
              </button>
            </form>
          </div>
        )}

        {activeTab === 'my-notes' && (
          <div className="space-y-8">
            <section>
              <h2 className="text-base font-bold text-slate-900 mb-3">My Uploaded Notes ({myUploads.length})</h2>
              {myUploads.length === 0 ? (
                <p className="text-xs text-slate-500 bg-white p-6 rounded-xl border border-slate-200">You have not uploaded any notes yet.</p>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="p-3">Title</th>
                        <th className="p-3">Subject / Unit</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {myUploads.map(n => (
                        <tr key={n.id}>
                          <td className="p-3 font-semibold text-slate-800">{n.title}</td>
                          <td className="p-3 text-slate-600">{n.subject} (Unit {n.unit})</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded font-semibold ${n.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                              {n.status}
                            </span>
                          </td>
                          <td className="p-3 text-right space-x-2">
                            <button onClick={() => setEditingNote(n)} className="text-blue-600 hover:underline font-medium cursor-pointer">Edit</button>
                            <button onClick={() => handleDeleteNote(n.id)} className="text-red-600 hover:underline font-medium cursor-pointer">Delete</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900 mb-3">Bookmarked Notes ({userBookmarks.length})</h2>
              {userBookmarks.length === 0 ? (
                <p className="text-xs text-slate-500 bg-white p-6 rounded-xl border border-slate-200">No bookmarked notes yet.</p>
              ) : (
                <div className="grid md:grid-cols-2 gap-3">
                  {notes.filter(n => userBookmarks.includes(n.id)).map(n => (
                    <div key={n.id} className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-xs text-slate-900">{n.title}</p>
                        <p className="text-[11px] text-slate-500">{n.subject} • Unit {n.unit}</p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => handlePreview(n)} className="px-2.5 py-1.5 bg-slate-100 rounded text-xs font-semibold cursor-pointer">View</button>
                        <button onClick={() => toggleBookmark(n.id)} className="px-2.5 py-1.5 bg-red-50 text-red-600 rounded text-xs font-semibold cursor-pointer">Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'admin' && currentUser.role === 'ADMIN' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500">Total Users</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{users.length}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500">Total Notes</p>
                <p className="text-2xl font-bold text-blue-600 mt-1">{notes.length}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500">Approved Notes</p>
                <p className="text-2xl font-bold text-emerald-600 mt-1">{notes.filter(n => n.status === 'APPROVED').length}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500">Pending Review</p>
                <p className="text-2xl font-bold text-amber-600 mt-1">{notes.filter(n => n.status === 'PENDING').length}</p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 font-bold text-sm text-slate-800">Content Moderation Queue</div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="p-3">Note Title</th>
                      <th className="p-3">Branch/Sem</th>
                      <th className="p-3">Uploader</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Moderation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {notes.map(n => (
                      <tr key={n.id}>
                        <td className="p-3 font-semibold text-slate-800">{n.title}</td>
                        <td className="p-3">{n.branch} • Sem {n.semester}</td>
                        <td className="p-3">{n.uploaderName}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded font-semibold ${n.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : n.status === 'PENDING' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>
                            {n.status}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-2">
                          <button onClick={() => handlePreview(n)} className="text-slate-700 hover:underline cursor-pointer">Inspect</button>
                          {n.status !== 'APPROVED' && (
                            <button
                              onClick={() => setNotes(notes.map(item => item.id === n.id ? { ...item, status: 'APPROVED' } : item))}
                              className="text-emerald-600 font-semibold hover:underline cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          <button onClick={() => handleDeleteNote(n.id)} className="text-red-600 font-semibold hover:underline cursor-pointer">Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Edit Metadata Modal */}
      {editingNote && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Edit Note Metadata</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
              <input
                type="text"
                value={editingNote.title}
                onChange={e => setEditingNote({ ...editingNote, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Keywords</label>
              <input
                type="text"
                value={editingNote.keywords}
                onChange={e => setEditingNote({ ...editingNote, keywords: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEditingNote(null)} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer">Cancel</button>
              <button
                onClick={() => {
                  setNotes(notes.map(n => n.id === editingNote.id ? editingNote : n));
                  setEditingNote(null);
                }}
                className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Split-Pane PDF Preview Modal */}
      {previewNote && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-3 md:p-6 z-50">
          <div className="bg-white rounded-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{previewNote.title}</h3>
                <p className="text-xs text-slate-500">{previewNote.branch} • Sem {previewNote.semester} • {previewNote.subject} • Unit {previewNote.unit}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownload(previewNote)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </button>
                <button
                  onClick={() => { setPreviewNote(null); if (previewUrl) URL.revokeObjectURL(previewUrl); setPreviewUrl(''); }}
                  className="p-1.5 text-slate-500 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 grid md:grid-cols-4 overflow-hidden">
              <div className="md:col-span-3 bg-slate-800 h-full">
                <iframe src={previewUrl} title="PDF Preview" className="w-full h-full border-0" />
              </div>
              <div className="p-5 bg-white border-l border-slate-200 overflow-y-auto space-y-4 text-xs">
                <div>
                  <span className="text-slate-400 uppercase font-semibold text-[10px]">Category</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{previewNote.category}</p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-semibold text-[10px]">Uploaded By</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{previewNote.uploaderName}</p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-semibold text-[10px]">File Details</span>
                  <p className="text-slate-700 mt-0.5">{previewNote.fileName} ({(previewNote.fileSize / 1024).toFixed(1)} KB)</p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-semibold text-[10px]">Upload Date</span>
                  <p className="text-slate-700 mt-0.5">{previewNote.createdAt}</p>
                </div>
                {previewNote.keywords && (
                  <div>
                    <span className="text-slate-400 uppercase font-semibold text-[10px]">Tags / Keywords</span>
                    <p className="text-slate-700 mt-0.5">{previewNote.keywords}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
