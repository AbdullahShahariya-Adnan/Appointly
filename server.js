'use strict';

require('dotenv').config();

const express      = require('express');
const sqlite3      = require('sqlite3').verbose();
const bcrypt       = require('bcrypt');
const session      = require('express-session');
const path         = require('path');
const errorHandler = require('./middleware/errorHandler');
const appointmentRoutes = require('./routes/appointmentRoutes');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Database ──────────────────────────────────────────────────────────────────
const db = new sqlite3.Database(
    process.env.DB_PATH || './appointments.db',
    (err) => {
        if (err) { console.error('❌  DB error:', err.message); process.exit(1); }
        console.log('✅  Connected to SQLite database.');
    }
);

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        username   TEXT    UNIQUE NOT NULL,
        password   TEXT    NOT NULL,
        created_at TEXT    DEFAULT (datetime('now'))
    )`);
    db.run(`CREATE TABLE IF NOT EXISTS appointments (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        userId     INTEGER NOT NULL,
        name       TEXT    NOT NULL,
        service    TEXT    NOT NULL,
        date       TEXT    NOT NULL,
        time       TEXT    NOT NULL,
        created_at TEXT    DEFAULT (datetime('now')),
        FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
    )`);
});

app.set('db', db);

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret:            process.env.SESSION_SECRET || 'dev-secret',
    resave:            false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 3_600_000 }
}));

// ── Auth Routes ───────────────────────────────────────────────────────────────
app.post('/api/signup', async (req, res, next) => {
    try {
        const { username, password } = req.body;
        if (!username || !password)
            return res.status(400).json({ error: 'Username and password are required.' });
        if (username.length < 3 || username.length > 20)
            return res.status(400).json({ error: 'Username must be 3-20 characters.' });
        if (!/^[a-zA-Z0-9_]+$/.test(username))
            return res.status(400).json({ error: 'Username: letters, numbers, underscores only.' });
        if (password.length < 6)
            return res.status(400).json({ error: 'Password must be at least 6 characters.' });

        const hashed = await bcrypt.hash(password, 10);
        db.run('INSERT INTO users (username, password) VALUES (?, ?)', [username, hashed], function (err) {
            if (err) {
                if (err.message.includes('UNIQUE'))
                    return res.status(409).json({ error: 'Username already exists.' });
                return next(err);
            }
            res.status(201).json({ message: 'Account created successfully.' });
        });
    } catch (err) { next(err); }
});

app.post('/api/login', (req, res, next) => {
    const { username, password } = req.body;
    if (!username || !password)
        return res.status(400).json({ error: 'Username and password are required.' });

    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
        if (err) return next(err);
        if (!user) return res.status(401).json({ error: 'Invalid credentials.' });
        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ error: 'Invalid credentials.' });
        req.session.userId   = user.id;
        req.session.username = user.username;
        res.json({ message: 'Logged in successfully.' });
    });
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(() => res.json({ message: 'Logged out.' }));
});

app.get('/api/me', (req, res) => {
    if (req.session && req.session.userId)
        return res.json({ loggedIn: true, username: req.session.username });
    res.json({ loggedIn: false });
});

// ── Settings Route ────────────────────────────────────────────────────────────
app.put('/api/settings/password', async (req, res, next) => {
    if (!req.session || !req.session.userId)
        return res.status(401).json({ error: 'Unauthorized.' });
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword)
            return res.status(400).json({ error: 'Both fields are required.' });
        if (newPassword.length < 6)
            return res.status(400).json({ error: 'New password must be at least 6 characters.' });

        db.get('SELECT * FROM users WHERE id = ?', [req.session.userId], async (err, user) => {
            if (err) return next(err);
            if (!user) return res.status(404).json({ error: 'User not found.' });
            const match = await bcrypt.compare(currentPassword, user.password);
            if (!match) return res.status(401).json({ error: 'Current password is incorrect.' });
            const hashed = await bcrypt.hash(newPassword, 10);
            db.run('UPDATE users SET password = ? WHERE id = ?', [hashed, req.session.userId], (err2) => {
                if (err2) return next(err2);
                res.json({ message: 'Password updated successfully.' });
            });
        });
    } catch (err) { next(err); }
});

// ── Appointment Routes ────────────────────────────────────────────────────────
app.use('/api/appointments', appointmentRoutes);

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
});

// ── Error Handler ─────────────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => console.log(`🚀  Appointly → http://localhost:${PORT}`));

process.on('SIGINT', () => {
    db.close(() => { console.log('\n📴  Server shut down.'); process.exit(0); });
});
