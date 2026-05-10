// ============================================================
//  Smart Campus Lost & Found System — Phase 1
//  server.js  (Entry point)
//  Run: node server.js
// ============================================================

const express = require('express');
const session = require('express-session');
const path    = require('path');
const db      = require('./db');

const authRoutes  = require('./routes/auth');
const itemRoutes  = require('./routes/items');
const claimRoutes = require('./routes/claims');

const app = express();

// ── Middleware ───────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(session({
  secret: 'change-this-to-a-long-random-string',  // replace before submission
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 }  // 1 day
}));

// ── Routes ───────────────────────────────────────────────────
app.use('/api/auth',   authRoutes);
app.use('/api/items',  itemRoutes);
app.use('/api/claims', claimRoutes);

// ── Start ────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));