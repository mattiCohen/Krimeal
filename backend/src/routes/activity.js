const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAdmin);

// תגובות, דירוגים ותמונות של אורחים (לא של השפים עצמם), מכל המנות.
// item_key מזהה כל הודעה לסימון נקרא/לא נקרא. דירוג שהשתנה מקבל מפתח חדש ונחשב שוב חדש
const FEED = `
  SELECT 'comment' AS kind, 'comment:' || c.id AS item_key, c.id, c.created_at AS at, c.body, NULL::smallint AS stars,
         (c.parent_id IS NOT NULL) AS is_reply, NULL::text AS image_url, NULL::boolean AS approved,
         r.id AS recipe_id, r.title AS recipe_title, u.name AS author,
         EXISTS (SELECT 1 FROM comments a JOIN users au ON au.id = a.user_id
                 WHERE a.parent_id = c.id AND au.role = 'admin') AS replied
  FROM comments c JOIN users u ON u.id = c.user_id JOIN recipes r ON r.id = c.recipe_id
  WHERE u.role <> 'admin'
  UNION ALL
  SELECT 'rating', 'rating:' || t.user_id || ':' || t.recipe_id || ':' || floor(extract(epoch FROM t.updated_at))::bigint,
         t.recipe_id, t.updated_at, NULL, t.stars, FALSE, NULL, NULL, r.id, r.title, u.name, FALSE
  FROM ratings t JOIN users u ON u.id = t.user_id JOIN recipes r ON r.id = t.recipe_id
  WHERE u.role <> 'admin'
  UNION ALL
  SELECT 'photo', 'photo:' || p.id, p.id, p.created_at, p.caption, NULL, FALSE, p.image_url, p.approved,
         r.id, r.title, u.name, FALSE
  FROM user_photos p JOIN users u ON u.id = p.user_id JOIN recipes r ON r.id = p.recipe_id
  WHERE u.role <> 'admin'`;

// נקרא: אם סומן ידנית – לפי הסימון. אחרת – אם הגיע לפני "סימון הכול כנקרא" האחרון
const WITH_READ = `
  SELECT f.*, COALESCE(ar.is_read, f.at <= me.activity_seen_at) AS is_read
  FROM (${FEED}) f
  CROSS JOIN (SELECT activity_seen_at FROM users WHERE id = $1) me
  LEFT JOIN activity_reads ar ON ar.user_id = $1 AND ar.item_key = f.item_key`;

function needAccount(req, res, next) {
  if (!req.user.id) return res.status(403).json({ error: 'צריך להתחבר עם חשבון' });
  return next();
}
router.use(needAccount);

// GET /api/activity/count → { count } כמה לא נקראו
router.get('/count', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`SELECT COUNT(*)::int AS count FROM (${WITH_READ}) x WHERE NOT x.is_read`, [req.user.id]);
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /api/activity → 150 האחרונים, עם נקרא/לא נקרא והאם עניתם
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`${WITH_READ} ORDER BY f.at DESC LIMIT 150`, [req.user.id]);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/activity/read  { keys: [...], is_read: true|false }
router.post('/read', async (req, res, next) => {
  const keys = Array.isArray(req.body.keys) ? req.body.keys.map(String).filter((k) => /^[a-z]+:[\d:]+$/.test(k)) : [];
  if (!keys.length || keys.length > 200) return res.status(400).json({ error: 'אין מה לסמן' });
  try {
    await pool.query(
      `INSERT INTO activity_reads (user_id, item_key, is_read)
       SELECT $1, k, $3 FROM unnest($2::text[]) AS k
       ON CONFLICT (user_id, item_key) DO UPDATE SET is_read = EXCLUDED.is_read`,
      [req.user.id, keys, req.body.is_read !== false],
    );
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

// POST /api/activity/seen → סימון הכול כנקרא
router.post('/seen', async (req, res, next) => {
  try {
    await pool.query('UPDATE users SET activity_seen_at = now() WHERE id = $1', [req.user.id]);
    await pool.query('DELETE FROM activity_reads WHERE user_id = $1', [req.user.id]);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
