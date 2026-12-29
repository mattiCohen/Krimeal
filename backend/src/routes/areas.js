const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { isImageUrl } = require('../validate');

const router = express.Router();

// GET /api/areas – כל החדרים, עם מספר התמונות והמנות
router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT a.*,
              (SELECT COUNT(*)::int FROM area_images i WHERE i.area_slug = a.slug) AS image_count,
              (SELECT COUNT(*)::int FROM recipes r WHERE r.area_slug = a.slug AND r.is_published) AS recipe_count
         FROM areas a
        ORDER BY a.sort_order`,
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/areas/:slug – חדר אחד עם הגלריה שלו (המנות נשלפות דרך /api/recipes?area=)
router.get('/:slug', async (req, res, next) => {
  try {
    const area = await pool.query('SELECT * FROM areas WHERE slug = $1', [req.params.slug]);
    if (!area.rows[0]) return res.status(404).json({ error: 'החדר לא נמצא' });
    const images = await pool.query(
      'SELECT id, image_url, caption FROM area_images WHERE area_slug = $1 ORDER BY sort_order, id',
      [req.params.slug],
    );
    return res.json({ ...area.rows[0], images: images.rows });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/areas/:slug  (ניהול) – תיאור קצר, טקסט ארוך לעמוד החדר ותמונה ראשית
router.put('/:slug', requireAdmin, async (req, res, next) => {
  const text = (v) => (typeof v === 'string' ? v.trim() : null);
  const description = text(req.body.description);
  const about = text(req.body.about);
  const imageUrl = text(req.body.image_url);
  if (imageUrl && !isImageUrl(imageUrl)) {
    return res.status(400).json({ error: 'כתובת התמונה לא תקינה' });
  }
  try {
    const { rows } = await pool.query(
      `UPDATE areas SET description = COALESCE($1, description),
                        about       = COALESCE($2, about),
                        image_url   = COALESCE($3, image_url)
        WHERE slug = $4 RETURNING *`,
      [description, about, imageUrl, req.params.slug],
    );
    if (!rows[0]) return res.status(404).json({ error: 'החדר לא נמצא' });
    return res.json(rows[0]);
  } catch (err) {
    return next(err);
  }
});

// POST /api/areas/:slug/images  (ניהול)  { image_url, caption }
router.post('/:slug/images', requireAdmin, async (req, res, next) => {
  const imageUrl = typeof req.body.image_url === 'string' ? req.body.image_url.trim() : '';
  const caption = typeof req.body.caption === 'string' ? req.body.caption.trim().slice(0, 200) : '';
  if (!isImageUrl(imageUrl)) return res.status(400).json({ error: 'כתובת התמונה לא תקינה' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO area_images (area_slug, image_url, caption, sort_order)
       SELECT $1, $2, $3, COALESCE(MAX(sort_order), 0) + 1 FROM area_images WHERE area_slug = $1
       RETURNING id, image_url, caption`,
      [req.params.slug, imageUrl, caption],
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23503') return res.status(404).json({ error: 'החדר לא נמצא' });
    return next(err);
  }
});

// DELETE /api/areas/:slug/images/:id  (ניהול)
router.delete('/:slug/images/:id', requireAdmin, async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'מזהה לא תקין' });
  try {
    const { rowCount } = await pool.query('DELETE FROM area_images WHERE id = $1 AND area_slug = $2', [id, req.params.slug]);
    if (!rowCount) return res.status(404).json({ error: 'התמונה לא נמצאה' });
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
