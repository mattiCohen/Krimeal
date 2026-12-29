const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAdmin);

// תגובות ודירוגים של אורחים (לא של השפים עצמם), מכל המנות
const FEED = `
  SELECT 'comment' AS kind, c.id, c.created_at AS at, c.body, NULL::smallint AS stars, (c.parent_id IS NOT NULL) AS is_reply,
         r.id AS recipe_id, r.title AS recipe_title, u.name AS author
  FROM comments c JOIN users u ON u.id = c.user_id JOIN recipes r ON r.id = c.recipe_id
  WHERE u.role <> 'admin'
  UNION ALL
  SELECT 'rating', t.recipe_id, t.updated_at, NULL, t.stars, FALSE, r.id, r.title, u.name
  FROM ratings t JOIN users u ON u.id = t.user_id JOIN recipes r ON r.id = t.recipe_id
  WHERE u.role <> 'admin'`;

async function seenAt(userId) {
  if (!userId) return new Date(0);
  const { rows } = await pool.query('SELECT activity_seen_at FROM users WHERE id = $1', [userId]);
  return rows[0]?.activity_seen_at || new Date(0);
}

// GET /api/activity/count → { count } חדשים מאז הפעם האחרונה שנכנסתם להודעות
router.get('/count', async (req, res, next) => {
  try {
    const since = await seenAt(req.user.id);
    const { rows } = await pool.query(`SELECT COUNT(*)::int AS count FROM (${FEED}) f WHERE f.at > $1`, [since]);
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /api/activity → 100 האחרונים, עם סימון מה חדש
router.get('/', async (req, res, next) => {
  try {
    const since = await seenAt(req.user.id);
    const { rows } = await pool.query(
      `SELECT f.*, (f.at > $1) AS is_new FROM (${FEED}) f ORDER BY f.at DESC LIMIT 100`,
      [since],
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/activity/seen → הכול מסומן כנקרא
router.post('/seen', async (req, res, next) => {
  try {
    if (req.user.id) await pool.query('UPDATE users SET activity_seen_at = now() WHERE id = $1', [req.user.id]);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
