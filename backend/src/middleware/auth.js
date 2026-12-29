const crypto = require('crypto');
const { verify } = require('../auth/token');
const { pool } = require('../db');

function bearer(req) {
  const header = req.get('authorization') || '';
  return header.startsWith('Bearer ') ? header.slice(7) : '';
}

// סיסמת הניהול הישנה (ADMIN_TOKEN) עדיין עובדת, למקרה חירום
function isLegacyAdminToken(token) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || !token) return false;
  const a = crypto.createHash('sha256').update(token).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

// מזהה את המשתמש אם שלח טוקן. לא חוסם אורחים
function loadUser(req, _res, next) {
  const token = bearer(req);
  if (isLegacyAdminToken(token)) {
    req.user = { id: null, role: 'admin', name: 'ניהול' };
  } else if (token) {
    try {
      const payload = verify(token);
      if (payload) {
        req.user = { id: payload.sub, role: payload.role, name: payload.name };
        // מסמנים שהמשתמש היה באתר (לכל היותר פעם ב-5 דקות, בלי לעכב את הבקשה)
        pool
          .query(
            `UPDATE users SET last_seen_at = now()
             WHERE id = $1 AND (last_seen_at IS NULL OR last_seen_at < now() - interval '5 minutes')`,
            [payload.sub],
          )
          .catch(() => {});
      }
    } catch (err) {
      console.error(err.message);
    }
  }
  next();
}

function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'צריך להתחבר' });
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'צריך להתחבר' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'אין הרשאת ניהול' });
  return next();
}

module.exports = { loadUser, requireUser, requireAdmin };
