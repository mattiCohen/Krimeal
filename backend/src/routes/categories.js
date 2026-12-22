const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/categories – לפי סדר התפריט, עם מספר המנות בכל קטגוריה
router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT c.id, c.name, c.sort_order, COUNT(r.id)::int AS recipe_count
         FROM categories c
         LEFT JOIN recipes r ON r.category = c.name
        GROUP BY c.id
        ORDER BY c.sort_order, c.id`,
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/categories  (ניהול)  { name, sort_order }
router.post('/', requireAdmin, async (req, res, next) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  if (!name) return res.status(400).json({ error: 'חסר שם לקטגוריה' });
  const sortOrder = Number.isInteger(Number(req.body.sort_order)) && req.body.sort_order !== ''
    ? Number(req.body.sort_order)
    : null;
  try {
    const { rows } = await pool.query(
      `INSERT INTO categories (name, sort_order)
       VALUES ($1, COALESCE($2, (SELECT COALESCE(MAX(sort_order), 0) + 10 FROM categories)))
       RETURNING *`,
      [name, sortOrder],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'הקטגוריה כבר קיימת' });
    next(err);
  }
});

// PUT /api/categories/:id  (ניהול)  { name, sort_order } – שינוי שם מעדכן גם את המנות
router.put('/:id', requireAdmin, async (req, res, next) => {
  const id = Number(req.params.id);
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const sortOrder = Number(req.body.sort_order);
  if (!Number.isInteger(id) || !name || !Number.isInteger(sortOrder)) {
    return res.status(400).json({ error: 'נתונים לא תקינים' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const old = await client.query('SELECT name FROM categories WHERE id = $1 FOR UPDATE', [id]);
    if (!old.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'הקטגוריה לא נמצאה' });
    }
    const { rows } = await client.query(
      'UPDATE categories SET name = $1, sort_order = $2 WHERE id = $3 RETURNING *',
      [name, sortOrder, id],
    );
    await client.query('UPDATE recipes SET category = $1 WHERE category = $2', [name, old.rows[0].name]);
    await client.query('COMMIT');
    return res.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ error: 'כבר יש קטגוריה בשם הזה' });
    return next(err);
  } finally {
    client.release();
  }
});

// DELETE /api/categories/:id  (ניהול) – רק קטגוריה ריקה
router.delete('/:id', requireAdmin, async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'מזהה לא תקין' });
  try {
    const { rows } = await pool.query(
      `SELECT c.name, COUNT(r.id)::int AS n FROM categories c
         LEFT JOIN recipes r ON r.category = c.name
        WHERE c.id = $1 GROUP BY c.id`,
      [id],
    );
    if (!rows[0]) return res.status(404).json({ error: 'הקטגוריה לא נמצאה' });
    if (rows[0].n > 0) {
      return res.status(409).json({ error: `יש ${rows[0].n} מנות בקטגוריה. קודם צריך להעביר אותן לקטגוריה אחרת` });
    }
    await pool.query('DELETE FROM categories WHERE id = $1', [id]);
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
