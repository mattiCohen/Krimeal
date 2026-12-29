const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAdmin);

// GET /api/users → כל המשתמשים הרשומים, עם כמה דירגו, הגיבו ושמרו
router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.last_login_at,
              -- ההרשמה היא תמיד הפעולה הראשונה של המשתמש
              LEAST(u.created_at,
                    (SELECT MIN(c.created_at) FROM comments c WHERE c.user_id = u.id),
                    (SELECT MIN(t.updated_at) FROM ratings t WHERE t.user_id = u.id),
                    (SELECT MIN(f.created_at) FROM favorites f WHERE f.user_id = u.id)) AS created_at,
              GREATEST(u.created_at, u.last_login_at, u.last_seen_at,
                       (SELECT MAX(c.created_at) FROM comments c WHERE c.user_id = u.id),
                       (SELECT MAX(t.updated_at) FROM ratings t WHERE t.user_id = u.id)) AS last_active_at,
              (u.google_id IS NOT NULL) AS with_google,
              (SELECT COUNT(*)::int FROM ratings t WHERE t.user_id = u.id) AS ratings_count,
              (SELECT COUNT(*)::int FROM comments c WHERE c.user_id = u.id) AS comments_count,
              (SELECT COUNT(*)::int FROM favorites f WHERE f.user_id = u.id) AS favorites_count
       FROM users u
       ORDER BY u.created_at DESC`,
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/users/:id → הפירוט: הדירוגים והתגובות של המשתמש
router.get('/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'משתמש לא תקין' });
  try {
    const [ratings, comments] = await Promise.all([
      pool.query(
        `SELECT t.recipe_id, r.title AS recipe_title, t.stars, t.updated_at AS at
         FROM ratings t JOIN recipes r ON r.id = t.recipe_id
         WHERE t.user_id = $1 ORDER BY t.updated_at DESC`,
        [id],
      ),
      pool.query(
        `SELECT c.id, c.recipe_id, r.title AS recipe_title, c.body, c.created_at AS at, (c.parent_id IS NOT NULL) AS is_reply
         FROM comments c JOIN recipes r ON r.id = c.recipe_id
         WHERE c.user_id = $1 ORDER BY c.created_at DESC`,
        [id],
      ),
    ]);
    return res.json({ ratings: ratings.rows, comments: comments.rows });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
