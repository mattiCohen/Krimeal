const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

const isAdmin = (req) => req.user?.role === 'admin';

// GET /api/collections → תפריטים לאירוע, עם מספר המנות ותמונה מהמנה הראשונה
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT c.id, c.name, c.description, c.is_published, c.sort_order,
              COUNT(r.id)::int AS recipe_count,
              (ARRAY_AGG(r.image_url ORDER BY cr.sort_order) FILTER (WHERE r.image_url IS NOT NULL))[1] AS image_url,
              COALESCE(ARRAY_AGG(cr.recipe_id ORDER BY cr.sort_order) FILTER (WHERE cr.recipe_id IS NOT NULL), '{}') AS recipe_ids
       FROM collections c
       LEFT JOIN collection_recipes cr ON cr.collection_id = c.id
       LEFT JOIN recipes r ON r.id = cr.recipe_id AND (r.is_published OR $1)
       WHERE c.is_published OR $1
       GROUP BY c.id
       ORDER BY c.sort_order, c.created_at`,
      [isAdmin(req)],
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/collections/:id → התפריט והמנות שבו
router.get('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'תפריט לא תקין' });
  try {
    const c = await pool.query('SELECT * FROM collections WHERE id = $1 AND (is_published OR $2)', [id, isAdmin(req)]);
    if (!c.rows[0]) return res.status(404).json({ error: 'התפריט לא נמצא' });
    const recipes = await pool.query(
      `SELECT r.id, r.title, r.description, r.category, r.image_url, r.kashrut, r.created_at, r.prep_text,
              COALESCE(rt.rating_avg, 0) AS rating_avg, COALESCE(rt.rating_count, 0) AS rating_count
       FROM collection_recipes cr JOIN recipes r ON r.id = cr.recipe_id
       LEFT JOIN (SELECT recipe_id, ROUND(AVG(stars)::numeric, 1)::float8 AS rating_avg, COUNT(*)::int AS rating_count
                  FROM ratings GROUP BY recipe_id) rt ON rt.recipe_id = r.id
       WHERE cr.collection_id = $1 AND (r.is_published OR $2)
       ORDER BY cr.sort_order`,
      [id, isAdmin(req)],
    );
    return res.json({ ...c.rows[0], recipes: recipes.rows });
  } catch (err) {
    return next(err);
  }
});

function validate(body) {
  const name = String(body.name || '').trim();
  if (!name || name.length > 80) return { error: 'שם התפריט צריך להיות עד 80 תווים' };
  const ids = Array.isArray(body.recipe_ids) ? [...new Set(body.recipe_ids.map(Number))] : [];
  if (ids.length > 60 || ids.some((n) => !Number.isInteger(n) || n <= 0)) return { error: 'רשימת המנות לא תקינה' };
  return {
    value: {
      name,
      description: String(body.description || '').trim().slice(0, 300),
      is_published: body.is_published !== false,
      sort_order: Number.isInteger(Number(body.sort_order)) ? Number(body.sort_order) : 0,
      recipe_ids: ids,
    },
  };
}

async function save(id, v) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let collectionId = id;
    if (id) {
      const r = await client.query(
        'UPDATE collections SET name=$1, description=$2, is_published=$3, sort_order=$4 WHERE id=$5 RETURNING id',
        [v.name, v.description, v.is_published, v.sort_order, id],
      );
      if (!r.rows[0]) {
        await client.query('ROLLBACK');
        return null;
      }
    } else {
      const r = await client.query(
        'INSERT INTO collections (name, description, is_published, sort_order) VALUES ($1,$2,$3,$4) RETURNING id',
        [v.name, v.description, v.is_published, v.sort_order],
      );
      collectionId = r.rows[0].id;
    }
    await client.query('DELETE FROM collection_recipes WHERE collection_id = $1', [collectionId]);
    for (const [i, recipeId] of v.recipe_ids.entries()) {
      await client.query('INSERT INTO collection_recipes (collection_id, recipe_id, sort_order) VALUES ($1,$2,$3)', [
        collectionId,
        recipeId,
        i,
      ]);
    }
    await client.query('COMMIT');
    return collectionId;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

router.post('/', requireAdmin, async (req, res, next) => {
  const { value, error } = validate(req.body);
  if (error) return res.status(400).json({ error });
  try {
    return res.status(201).json({ id: await save(null, value) });
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'אחת המנות כבר לא קיימת' });
    return next(err);
  }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  const id = parseId(req.params.id);
  const { value, error } = validate(req.body);
  if (!id) return res.status(400).json({ error: 'תפריט לא תקין' });
  if (error) return res.status(400).json({ error });
  try {
    const saved = await save(id, value);
    if (!saved) return res.status(404).json({ error: 'התפריט לא נמצא' });
    return res.json({ id: saved });
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'אחת המנות כבר לא קיימת' });
    return next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'תפריט לא תקין' });
  try {
    await pool.query('DELETE FROM collections WHERE id = $1', [id]);
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
