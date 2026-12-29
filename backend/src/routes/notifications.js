const express = require('express');
const { pool } = require('../db');
const { requireUser } = require('../middleware/auth');

const router = express.Router();
router.use(requireUser, (req, res, next) => {
  if (!req.user.id) return res.status(403).json({ error: 'צריך להתחבר עם חשבון' });
  return next();
});

// תשובות שאחרים כתבו לתגובות שלי, עם סימון מה נקרא
const MINE = `
  SELECT rep.id, rep.body, rep.created_at, rep.recipe_id, r.title AS recipe_title,
         au.name AS author, (au.role = 'admin') AS is_chef, par.id AS parent_id, par.body AS my_comment,
         (rep.created_at <= me.notifications_seen_at OR nr.comment_id IS NOT NULL) AS is_read
  FROM comments rep
  JOIN comments par ON par.id = rep.parent_id
  JOIN users au ON au.id = rep.user_id
  JOIN recipes r ON r.id = rep.recipe_id
  JOIN users me ON me.id = $1
  LEFT JOIN notification_reads nr ON nr.user_id = $1 AND nr.comment_id = rep.id
  WHERE par.user_id = $1 AND rep.user_id <> $1`;

// GET /api/notifications/count → { count } שלא נקראו
router.get('/count', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`SELECT COUNT(*)::int AS count FROM (${MINE}) n WHERE NOT n.is_read`, [req.user.id]);
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /api/notifications → 50 האחרונות
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`${MINE} ORDER BY rep.created_at DESC LIMIT 50`, [req.user.id]);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/notifications/read  { ids: [...] } או { all: true }
router.post('/read', async (req, res, next) => {
  try {
    if (req.body.all === true) {
      await pool.query('UPDATE users SET notifications_seen_at = now() WHERE id = $1', [req.user.id]);
      return res.status(204).end();
    }
    const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 100) : [];
    if (!ids.length) return res.status(400).json({ error: 'לא נבחרו התראות' });
    await pool.query(
      `INSERT INTO notification_reads (user_id, comment_id)
       SELECT $1, c.id FROM comments c WHERE c.id = ANY($2)
       ON CONFLICT DO NOTHING`,
      [req.user.id, ids],
    );
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
