const express = require('express');
const { pool } = require('../db');
const { requireUser, requireAdmin } = require('../middleware/auth');
const { isImageUrl } = require('../validate');

const router = express.Router();

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// GET /api/recipes/:id/photos → "הכנתי את זה!": תמונות שאושרו (+ התמונות שלכם שמחכות לאישור)
router.get('/recipes/:id/photos', async (req, res, next) => {
  const recipeId = parseId(req.params.id);
  if (!recipeId) return res.status(400).json({ error: 'מנה לא תקינה' });
  try {
    const { rows } = await pool.query(
      `SELECT p.id, p.image_url, p.caption, p.approved, p.created_at, p.user_id, u.name AS author
       FROM user_photos p JOIN users u ON u.id = p.user_id
       WHERE p.recipe_id = $1 AND (p.approved OR p.user_id = $2 OR $3)
       ORDER BY p.created_at DESC`,
      [recipeId, req.user?.id || null, req.user?.role === 'admin'],
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// POST /api/recipes/:id/photos  { image_url, caption }
router.post('/recipes/:id/photos', requireUser, async (req, res, next) => {
  if (!req.user.id) return res.status(403).json({ error: 'צריך להתחבר עם חשבון' });
  const recipeId = parseId(req.params.id);
  const imageUrl = String(req.body.image_url || '').trim();
  const caption = String(req.body.caption || '').trim().slice(0, 200);
  if (!recipeId) return res.status(400).json({ error: 'מנה לא תקינה' });
  if (!isImageUrl(imageUrl)) return res.status(400).json({ error: 'התמונה לא תקינה' });
  try {
    const mine = await pool.query('SELECT COUNT(*)::int AS n FROM user_photos WHERE recipe_id = $1 AND user_id = $2', [
      recipeId,
      req.user.id,
    ]);
    if (mine.rows[0].n >= 5) return res.status(400).json({ error: 'אפשר להעלות עד 5 תמונות לכל מנה' });
    // תמונות של השפים מאושרות מיד
    const { rows } = await pool.query(
      `INSERT INTO user_photos (recipe_id, user_id, image_url, caption, approved)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [recipeId, req.user.id, imageUrl, caption, req.user.role === 'admin'],
    );
    return res.status(201).json({ id: rows[0].id, approved: req.user.role === 'admin' });
  } catch (err) {
    if (err.code === '23503') return res.status(404).json({ error: 'המנה לא נמצאה' });
    return next(err);
  }
});

// PUT /api/photos/:id/approve  { approved }  (שפים)
router.put('/photos/:id/approve', requireAdmin, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'תמונה לא תקינה' });
  try {
    await pool.query('UPDATE user_photos SET approved = $2 WHERE id = $1', [id, req.body.approved !== false]);
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/photos/:id – מי שהעלה או שף
router.delete('/photos/:id', requireUser, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'תמונה לא תקינה' });
  try {
    const { rows } = await pool.query('SELECT user_id FROM user_photos WHERE id = $1', [id]);
    if (!rows.length) return res.status(204).end();
    if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'אפשר למחוק רק תמונה שלכם' });
    }
    await pool.query('DELETE FROM user_photos WHERE id = $1', [id]);
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
