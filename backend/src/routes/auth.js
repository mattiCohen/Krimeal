const express = require('express');
const { pool } = require('../db');
const { hashPassword, verifyPassword } = require('../auth/password');
const { sign } = require('../auth/token');
const { verifyGoogleCredential } = require('../auth/google');
const { requireUser, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// מטי ומוטי: האימיילים שמקבלים הרשאת ניהול
function roleFor(email) {
  const admins = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email) ? 'admin' : 'customer';
}

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

// בכל התחברות מעדכנים את התפקיד לפי ADMIN_EMAILS, ומחזירים טוקן
async function startSession(user) {
  const role = roleFor(user.email);
  const { rows } = await pool.query(
    'UPDATE users SET role = $2, last_login_at = now() WHERE id = $1 RETURNING *',
    [user.id, role],
  );
  const u = rows[0];
  return { token: sign({ sub: u.id, role: u.role, name: u.name }), user: publicUser(u) };
}

router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (name.length < 2 || name.length > 60) return res.status(400).json({ error: 'השם צריך להיות בין 2 ל-60 תווים' });
    if (!EMAIL.test(email) || email.length > 200) return res.status(400).json({ error: 'כתובת האימייל לא תקינה' });
    if (password.length < 8 || password.length > 200) return res.status(400).json({ error: 'הסיסמה צריכה להיות לפחות 8 תווים' });

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length) return res.status(409).json({ error: 'כבר יש חשבון עם האימייל הזה. אפשר להתחבר' });

    const { rows } = await pool.query(
      'INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3) RETURNING *',
      [email, name, await hashPassword(password)],
    );
    return res.status(201).json(await startSession(rows[0]));
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    if (user && !user.password_hash && user.google_id) {
      return res.status(400).json({ error: 'החשבון הזה נפתח עם גוגל. התחברו עם הכפתור של גוגל' });
    }
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({ error: 'האימייל או הסיסמה לא נכונים' });
    }
    return res.json(await startSession(user));
  } catch (err) {
    return next(err);
  }
});

router.post('/google', async (req, res, next) => {
  try {
    const g = await verifyGoogleCredential(req.body.credential);
    if (!g) return res.status(401).json({ error: 'ההתחברות עם גוגל נכשלה' });

    // משתמש קיים לפי חשבון גוגל או לפי אימייל (מחברים ביניהם), אחרת חדש
    let { rows } = await pool.query('SELECT * FROM users WHERE google_id = $1 OR email = $2 ORDER BY google_id NULLS LAST LIMIT 1', [
      g.googleId,
      g.email,
    ]);
    if (rows.length) {
      ({ rows } = await pool.query('UPDATE users SET google_id = $2 WHERE id = $1 RETURNING *', [rows[0].id, g.googleId]));
    } else {
      ({ rows } = await pool.query('INSERT INTO users (email, name, google_id) VALUES ($1, $2, $3) RETURNING *', [
        g.email,
        g.name.slice(0, 60),
        g.googleId,
      ]));
    }
    return res.json(await startSession(rows[0]));
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    return next(err);
  }
});

// פרטי המשתמש המחובר (גם בודק שהטוקן עדיין בתוקף)
router.get('/me', requireUser, async (req, res, next) => {
  try {
    if (!req.user.id) return res.json({ user: { id: null, name: req.user.name, email: '', role: 'admin' } });
    const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    if (!rows.length) return res.status(401).json({ error: 'המשתמש לא נמצא' });
    return res.json({ user: publicUser(rows[0]) });
  } catch (err) {
    return next(err);
  }
});

// נשאר לתאימות: בודק הרשאת ניהול
router.get('/check', requireAdmin, (_req, res) => res.json({ ok: true }));

module.exports = router;
