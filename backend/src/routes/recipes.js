const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { validateRecipe } = require('../validate');

const router = express.Router();

const LIST_COLUMNS = `r.id, r.title, r.description, r.category, r.image_url, r.yield_text, r.prep_minutes,
  r.is_chef_selection, r.area_slug, COALESCE(rt.rating_avg, 0) AS rating_avg, COALESCE(rt.rating_count, 0) AS rating_count`;

// ממוצע הכוכבים של כל מנה
const RATINGS_JOIN = `LEFT JOIN (SELECT recipe_id, ROUND(AVG(stars)::numeric, 1)::float8 AS rating_avg, COUNT(*)::int AS rating_count
                                 FROM ratings GROUP BY recipe_id) rt ON rt.recipe_id = r.id`;

// מוודא שהקטגוריה של המנה קיימת גם בטבלת הקטגוריות
const ENSURE_CATEGORY = `INSERT INTO categories (name, sort_order)
  VALUES ($1, (SELECT COALESCE(MAX(sort_order), 0) + 10 FROM categories))
  ON CONFLICT (name) DO NOTHING`;

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// GET /api/recipes?category=...&area=kitchen&chef=true
// ממוין לפי סדר הקטגוריות בתפריט
router.get('/', async (req, res, next) => {
  try {
    const where = [];
    const params = [];
    if (req.query.category) {
      params.push(String(req.query.category));
      where.push(`r.category = $${params.length}`);
    }
    if (req.query.area) {
      params.push(String(req.query.area));
      where.push(`r.area_slug = $${params.length}`);
    }
    if (req.query.chef === 'true') {
      where.push('r.is_chef_selection = TRUE');
    }
    const sql = `SELECT ${LIST_COLUMNS}, COALESCE(c.sort_order, 100000) AS category_order
                 FROM recipes r LEFT JOIN categories c ON c.name = r.category
                 ${RATINGS_JOIN}
                 ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
                 ORDER BY category_order, r.category, r.title`;
    const { rows } = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/recipes/:id
router.get('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'מזהה לא תקין' });
  try {
    const { rows } = await pool.query(
      `SELECT r.*, a.name_he AS area_name_he, a.name_en AS area_name_en, c.id AS category_id
       FROM recipes r
       LEFT JOIN areas a ON a.slug = r.area_slug
       LEFT JOIN categories c ON c.name = r.category
       WHERE r.id = $1`,
      [id],
    );
    if (!rows[0]) return res.status(404).json({ error: 'המנה לא נמצאה' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// POST /api/recipes  (ניהול)
router.post('/', requireAdmin, async (req, res, next) => {
  const { value, error } = validateRecipe(req.body);
  if (error) return res.status(400).json({ error });
  try {
    await pool.query(ENSURE_CATEGORY, [value.category]);
    const { rows } = await pool.query(
      `INSERT INTO recipes (title, description, category, image_url, yield_text, prep_minutes, ingredients, steps,
                            is_chef_selection, area_slug)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [value.title, value.description, value.category, value.image_url, value.yield_text,
        value.prep_minutes, value.ingredients, value.steps, value.is_chef_selection, value.area_slug],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/recipes/:id  (ניהול)
router.put('/:id', requireAdmin, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'מזהה לא תקין' });
  const { value, error } = validateRecipe(req.body);
  if (error) return res.status(400).json({ error });
  try {
    await pool.query(ENSURE_CATEGORY, [value.category]);
    const { rows } = await pool.query(
      `UPDATE recipes SET title=$1, description=$2, category=$3, image_url=$4, yield_text=$5,
              prep_minutes=$6, ingredients=$7, steps=$8, is_chef_selection=$9, area_slug=$10
       WHERE id=$11 RETURNING *`,
      [value.title, value.description, value.category, value.image_url, value.yield_text,
        value.prep_minutes, value.ingredients, value.steps, value.is_chef_selection, value.area_slug, id],
    );
    if (!rows[0]) return res.status(404).json({ error: 'המנה לא נמצאה' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/recipes/:id  (ניהול)
router.delete('/:id', requireAdmin, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'מזהה לא תקין' });
  try {
    const { rowCount } = await pool.query('DELETE FROM recipes WHERE id = $1', [id]);
    if (!rowCount) return res.status(404).json({ error: 'המנה לא נמצאה' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
