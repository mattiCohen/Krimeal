const express = require('express');
const { pool } = require('../db');
const { requireUser } = require('../middleware/auth');

const router = express.Router();

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function summary(recipeId, userId) {
  const { rows } = await pool.query(
    `SELECT ROUND(AVG(stars)::numeric, 1)::float8 AS avg, COUNT(*)::int AS count,
            MAX(stars) FILTER (WHERE user_id = $2) AS mine
     FROM ratings WHERE recipe_id = $1`,
    [recipeId, userId || null],
  );
  const r = rows[0];
  // מי דירג: גלוי לכולם, האחרון למעלה
  const raters = await pool.query(
    `SELECT u.name, t.stars, (u.role = 'admin') AS is_chef
     FROM ratings t JOIN users u ON u.id = t.user_id
     WHERE t.recipe_id = $1
     ORDER BY t.updated_at DESC`,
    [recipeId],
  );
  return { avg: r.avg || 0, count: r.count, mine: r.mine || 0, raters: raters.rows };
}

// GET /api/recipes/:id/rating → { avg: 4.5, count: 6, mine: 5 }
router.get('/recipes/:id/rating', async (req, res, next) => {
  try {
    const recipeId = parseId(req.params.id);
    if (!recipeId) return res.status(400).json({ error: 'מנה לא תקינה' });
    return res.json(await summary(recipeId, req.user?.id));
  } catch (err) {
    return next(err);
  }
});

// PUT /api/recipes/:id/rating  { stars: 1..5 }
router.put('/recipes/:id/rating', requireUser, async (req, res, next) => {
  try {
    if (!req.user.id) return res.status(403).json({ error: 'צריך להתחבר עם חשבון' });
    const recipeId = parseId(req.params.id);
    const stars = Number(req.body.stars);
    if (!recipeId) return res.status(400).json({ error: 'מנה לא תקינה' });
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return res.status(400).json({ error: 'דירוג בין 1 ל-5' });
    await pool.query(
      `INSERT INTO ratings (user_id, recipe_id, stars) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, recipe_id) DO UPDATE SET stars = EXCLUDED.stars, updated_at = now()`,
      [req.user.id, recipeId, stars],
    );
    return res.json(await summary(recipeId, req.user.id));
  } catch (err) {
    if (err.code === '23503') return res.status(404).json({ error: 'המנה לא נמצאה' });
    return next(err);
  }
});

module.exports = router;
