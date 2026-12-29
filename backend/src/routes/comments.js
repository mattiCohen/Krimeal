const express = require('express');
const { pool } = require('../db');
const { requireUser } = require('../middleware/auth');

const router = express.Router();

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// תגובות באימוג'י שמותר להשתמש בהן
const EMOJIS = ['👍', '❤️', '😋', '😂', '👏', '🙏', '🔥', '😮'];

// לכל תגובה: כמה לחצו על כל אימוג'י, והאם אני לחצתי
async function withReactions(rows, userId) {
  if (!rows.length) return rows;
  const { rows: reactions } = await pool.query(
    `SELECT comment_id, emoji, COUNT(*)::int AS count, BOOL_OR(user_id = $2) AS mine
     FROM comment_reactions WHERE comment_id = ANY($1)
     GROUP BY comment_id, emoji`,
    [rows.map((r) => r.id), userId || null],
  );
  return rows.map((r) => ({
    ...r,
    reactions: reactions
      .filter((x) => x.comment_id === r.id)
      .sort((a, b) => EMOJIS.indexOf(a.emoji) - EMOJIS.indexOf(b.emoji))
      .map(({ emoji, count, mine }) => ({ emoji, count, mine })),
  }));
}

const SELECT = `SELECT c.id, c.parent_id, c.body, c.created_at, c.edited_at, c.user_id,
                       u.name AS author, (u.role = 'admin') AS is_chef, rt.stars
                FROM comments c JOIN users u ON u.id = c.user_id
                LEFT JOIN ratings rt ON rt.user_id = c.user_id AND rt.recipe_id = c.recipe_id`;

// GET /api/recipes/:id/comments → תגובות, ובתוך כל אחת התשובות של השפים
router.get('/recipes/:id/comments', async (req, res, next) => {
  try {
    const recipeId = parseId(req.params.id);
    if (!recipeId) return res.status(400).json({ error: 'מנה לא תקינה' });
    const found = await pool.query(`${SELECT} WHERE c.recipe_id = $1 ORDER BY c.created_at`, [recipeId]);
    const rows = await withReactions(found.rows, req.user?.id);
    const top = rows.filter((r) => !r.parent_id).map((r) => ({ ...r, replies: [] }));
    const byId = new Map(top.map((r) => [r.id, r]));
    rows.filter((r) => r.parent_id).forEach((r) => byId.get(r.parent_id)?.replies.push(r));
    return res.json(top.reverse()); // החדשה למעלה, התשובות לפי הסדר
  } catch (err) {
    return next(err);
  }
});

// POST /api/recipes/:id/comments  { body, parent_id? }
// כל משתמש רשום מגיב. רק שף (admin) עונה לתגובה
router.post('/recipes/:id/comments', requireUser, async (req, res, next) => {
  try {
    if (!req.user.id) return res.status(403).json({ error: 'צריך להתחבר עם חשבון' });
    const recipeId = parseId(req.params.id);
    if (!recipeId) return res.status(400).json({ error: 'מנה לא תקינה' });
    const body = String(req.body.body || '').trim();
    if (!body) return res.status(400).json({ error: 'התגובה ריקה' });
    if (body.length > 1000) return res.status(400).json({ error: 'התגובה ארוכה מדי (עד 1000 תווים)' });

    let parentId = null;
    if (req.body.parent_id != null) {
      if (req.user.role !== 'admin') return res.status(403).json({ error: 'רק השפים עונים לתגובות' });
      parentId = parseId(req.body.parent_id);
      const parent = await pool.query('SELECT recipe_id, parent_id FROM comments WHERE id = $1', [parentId]);
      const p = parent.rows[0];
      if (!p || p.recipe_id !== recipeId || p.parent_id) return res.status(400).json({ error: 'התגובה לא נמצאה' });
    }

    const { rows } = await pool.query(
      'INSERT INTO comments (recipe_id, user_id, parent_id, body) VALUES ($1, $2, $3, $4) RETURNING id',
      [recipeId, req.user.id, parentId, body],
    );
    const created = await pool.query(`${SELECT} WHERE c.id = $1`, [rows[0].id]);
    return res.status(201).json({ ...created.rows[0], reactions: [], replies: [] });
  } catch (err) {
    if (err.code === '23503') return res.status(404).json({ error: 'המנה לא נמצאה' });
    return next(err);
  }
});

// PUT /api/comments/:id  { body } – עריכת תגובה (רק מי שכתב אותה)
router.put('/comments/:id', requireUser, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const body = String(req.body.body || '').trim();
    if (!id) return res.status(400).json({ error: 'תגובה לא תקינה' });
    if (!body) return res.status(400).json({ error: 'התגובה ריקה' });
    if (body.length > 1000) return res.status(400).json({ error: 'התגובה ארוכה מדי (עד 1000 תווים)' });
    const { rows } = await pool.query('SELECT user_id FROM comments WHERE id = $1', [id]);
    if (!rows.length) return res.status(404).json({ error: 'התגובה לא נמצאה' });
    if (!req.user.id || rows[0].user_id !== req.user.id) return res.status(403).json({ error: 'אפשר לערוך רק תגובה שלכם' });
    const updated = await pool.query('UPDATE comments SET body = $2, edited_at = now() WHERE id = $1 RETURNING body, edited_at', [
      id,
      body,
    ]);
    return res.json(updated.rows[0]);
  } catch (err) {
    return next(err);
  }
});

// PUT /api/comments/:id/reactions  { emoji } – לוחצים פעם אחת מוסיף, פעם שנייה מוריד
router.put('/comments/:id/reactions', requireUser, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    const emoji = String(req.body.emoji || '');
    if (!id || !EMOJIS.includes(emoji)) return res.status(400).json({ error: 'תגובה לא תקינה' });
    if (!req.user.id) return res.status(403).json({ error: 'צריך להתחבר עם חשבון' });
    const removed = await pool.query('DELETE FROM comment_reactions WHERE comment_id = $1 AND user_id = $2 AND emoji = $3', [
      id,
      req.user.id,
      emoji,
    ]);
    if (!removed.rowCount) {
      await pool.query('INSERT INTO comment_reactions (comment_id, user_id, emoji) VALUES ($1, $2, $3)', [id, req.user.id, emoji]);
    }
    const [withR] = await withReactions([{ id }], req.user.id);
    return res.json(withR.reactions);
  } catch (err) {
    if (err.code === '23503') return res.status(404).json({ error: 'התגובה לא נמצאה' });
    return next(err);
  }
});

// DELETE /api/comments/:id  – הכותב או שף
router.delete('/comments/:id', requireUser, async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'תגובה לא תקינה' });
    const { rows } = await pool.query('SELECT user_id FROM comments WHERE id = $1', [id]);
    if (!rows.length) return res.status(204).end();
    const isOwner = req.user.id && rows[0].user_id === req.user.id;
    if (!isOwner && req.user.role !== 'admin') return res.status(403).json({ error: 'אפשר למחוק רק תגובה שלכם' });
    await pool.query('DELETE FROM comments WHERE id = $1', [id]);
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
