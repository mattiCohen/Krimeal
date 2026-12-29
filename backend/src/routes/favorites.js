const express = require('express');
const { pool } = require('../db');
const { requireUser } = require('../middleware/auth');

const router = express.Router();

// רק משתמש רשום (לא סיסמת החירום) יכול לשמור מועדפים
router.use(requireUser, (req, res, next) => {
  if (!req.user.id) return res.status(403).json({ error: 'צריך להתחבר עם חשבון' });
  return next();
});

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// GET /api/favorites/ids → [3, 8, 12]  (כדי לצבוע את הלבבות)
router.get('/ids', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT recipe_id FROM favorites WHERE user_id = $1', [req.user.id]);
    res.json(rows.map((r) => r.recipe_id));
  } catch (err) {
    next(err);
  }
});

// GET /api/favorites → המנות עצמן, האחרונה שסומנה ראשונה
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.id, r.title, r.description, r.category, r.image_url, r.yield_text, r.prep_minutes, r.prep_text,
              r.is_chef_selection, r.area_slug, r.kashrut, r.is_published, r.created_at,
              COALESCE(rt.rating_avg, 0) AS rating_avg, COALESCE(rt.rating_count, 0) AS rating_count
       FROM favorites f JOIN recipes r ON r.id = f.recipe_id
       LEFT JOIN (SELECT recipe_id, ROUND(AVG(stars)::numeric, 1)::float8 AS rating_avg, COUNT(*)::int AS rating_count
                  FROM ratings GROUP BY recipe_id) rt ON rt.recipe_id = r.id
       WHERE f.user_id = $1 AND r.is_published
       ORDER BY f.created_at DESC`,
      [req.user.id],
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.put('/:recipeId', async (req, res, next) => {
  try {
    const recipeId = parseId(req.params.recipeId);
    if (!recipeId) return res.status(400).json({ error: 'מנה לא תקינה' });
    await pool.query(
      `INSERT INTO favorites (user_id, recipe_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [req.user.id, recipeId],
    );
    return res.status(204).end();
  } catch (err) {
    if (err.code === '23503') return res.status(404).json({ error: 'המנה לא נמצאה' });
    return next(err);
  }
});

router.delete('/:recipeId', async (req, res, next) => {
  try {
    const recipeId = parseId(req.params.recipeId);
    if (!recipeId) return res.status(400).json({ error: 'מנה לא תקינה' });
    await pool.query('DELETE FROM favorites WHERE user_id = $1 AND recipe_id = $2', [req.user.id, recipeId]);
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
