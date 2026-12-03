const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { validateRecipe } = require('../validate');

const router = express.Router();

const LIST_COLUMNS = 'id, title, description, category, image_url, servings, prep_minutes, is_chef_selection';

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// GET /api/recipes?category=...&chef=true
router.get('/', async (req, res, next) => {
  try {
    const where = [];
    const params = [];
    if (req.query.category) {
      params.push(String(req.query.category));
      where.push(`category = $${params.length}`);
    }
    if (req.query.chef === 'true') {
      where.push('is_chef_selection = TRUE');
    }
    const sql = `SELECT ${LIST_COLUMNS} FROM recipes
                 ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
                 ORDER BY category, title`;
    const { rows } = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/recipes/categories
router.get('/categories', async (_req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT DISTINCT category FROM recipes ORDER BY category');
    res.json(rows.map((r) => r.category));
  } catch (err) {
    next(err);
  }
});

// GET /api/recipes/:id
router.get('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'מזהה לא תקין' });
  try {
    const { rows } = await pool.query('SELECT * FROM recipes WHERE id = $1', [id]);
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
    const { rows } = await pool.query(
      `INSERT INTO recipes (title, description, category, image_url, servings, prep_minutes, ingredients, steps, is_chef_selection)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [value.title, value.description, value.category, value.image_url, value.servings,
        value.prep_minutes, value.ingredients, value.steps, value.is_chef_selection],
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
    const { rows } = await pool.query(
      `UPDATE recipes SET title=$1, description=$2, category=$3, image_url=$4, servings=$5,
              prep_minutes=$6, ingredients=$7, steps=$8, is_chef_selection=$9
       WHERE id=$10 RETURNING *`,
      [value.title, value.description, value.category, value.image_url, value.servings,
        value.prep_minutes, value.ingredients, value.steps, value.is_chef_selection, id],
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
