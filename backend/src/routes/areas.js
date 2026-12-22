const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/areas
router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM areas ORDER BY sort_order');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// PUT /api/areas/:slug  (ניהול) – עדכון תיאור ותמונה
router.put('/:slug', requireAdmin, async (req, res, next) => {
  const description = typeof req.body.description === 'string' ? req.body.description.trim() : null;
  const imageUrl = typeof req.body.image_url === 'string' ? req.body.image_url.trim() : null;
  if (imageUrl && !/^(https?:\/\/\S+|\/uploads\/[\w.-]+)$/i.test(imageUrl)) {
    return res.status(400).json({ error: 'כתובת התמונה לא תקינה' });
  }
  try {
    const { rows } = await pool.query(
      `UPDATE areas SET description = COALESCE($1, description), image_url = COALESCE($2, image_url)
       WHERE slug = $3 RETURNING *`,
      [description, imageUrl, req.params.slug],
    );
    if (!rows[0]) return res.status(404).json({ error: 'האזור לא נמצא' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
