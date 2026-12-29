const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');
const { validateRecipe } = require('../validate');

const router = express.Router();

const LIST_COLUMNS = `r.id, r.title, r.description, r.category, r.image_url, r.yield_text, r.prep_minutes, r.prep_text,
  r.is_chef_selection, r.area_slug, r.kashrut, r.is_published, r.created_at, COALESCE(rt.rating_avg, 0) AS rating_avg, COALESCE(rt.rating_count, 0) AS rating_count`;

// ממוצע הכוכבים של כל מנה
const RATINGS_JOIN = `LEFT JOIN (SELECT recipe_id, ROUND(AVG(stars)::numeric, 1)::float8 AS rating_avg, COUNT(*)::int AS rating_count
                                 FROM ratings GROUP BY recipe_id) rt ON rt.recipe_id = r.id`;

// מוודא שהקטגוריה של המנה קיימת גם בטבלת הקטגוריות
const ENSURE_CATEGORY = `INSERT INTO categories (name, sort_order)
  VALUES ($1, (SELECT COALESCE(MAX(sort_order), 0) + 10 FROM categories))
  ON CONFLICT (name) DO NOTHING`;

const KASHRUT_HE = { meat: 'בשרי', dairy: 'חלבי' };

// מנה בשרית לא נכנסת לאגף חלבי, ולהפך. פרווה מתאימה לכל מקום
async function checkRoomKashrut(value) {
  if (!value.area_slug || value.kashrut === 'parve') return null;
  const { rows } = await pool.query('SELECT name_he, kashrut FROM areas WHERE slug = $1', [value.area_slug]);
  const area = rows[0];
  if (area && area.kashrut && area.kashrut !== value.kashrut) {
    return `${area.name_he} הוא אגף ${KASHRUT_HE[area.kashrut]}. אפשר להגיש שם רק מנה ${KASHRUT_HE[area.kashrut]}ת או פרווה`;
  }
  return null;
}

// אי אפשר להציע מנה בשרית לצד חלבית ולהפך
async function checkPairings(value, selfId) {
  if (!value.pairing_ids.length) return null;
  const { rows } = await pool.query('SELECT id, title, kashrut, area_slug FROM recipes WHERE id = ANY($1)', [value.pairing_ids]);
  if (rows.length !== value.pairing_ids.length) return 'אחת המנות שנבחרו ל"הולך טוב עם" כבר לא קיימת';
  if (selfId && value.pairing_ids.includes(selfId)) return 'מנה לא יכולה ללכת עם עצמה';

  // מנה שיש לה חדר: רק מנות מאותו חדר
  if (value.area_slug) {
    const other = rows.find((r) => r.area_slug !== value.area_slug);
    if (other) return `"${other.title}" לא מוגשת באותו חדר. אפשר לבחור רק מנות מאותו חדר`;
  }

  // מנה פרווה בחדר חלבי נחשבת חלבית (ובחדר בשרי – בשרית)
  let side = value.kashrut;
  if (side === 'parve' && value.area_slug) {
    const area = await pool.query('SELECT kashrut FROM areas WHERE slug = $1', [value.area_slug]);
    side = area.rows[0]?.kashrut || 'parve';
  }
  const clash = rows.find((r) => (side === 'meat' && r.kashrut === 'dairy') || (side === 'dairy' && r.kashrut === 'meat'));
  if (clash) return `"${clash.title}" ${KASHRUT_HE[clash.kashrut]}ת, ולא מתאימה כאן`;
  if (rows.some((r) => r.kashrut === 'meat') && rows.some((r) => r.kashrut === 'dairy')) {
    return 'אי אפשר לבחור באותה רשימה גם מנות בשריות וגם חלביות';
  }
  return null;
}

async function savePairings(recipeId, ids) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM recipe_pairings WHERE recipe_id = $1', [recipeId]);
    for (const [i, pairedId] of ids.entries()) {
      await client.query('INSERT INTO recipe_pairings (recipe_id, paired_id, sort_order) VALUES ($1, $2, $3)', [
        recipeId,
        pairedId,
        i,
      ]);
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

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
    // טיוטות (לא מוצגות לציבור) רואים רק השפים
    if (req.user?.role !== 'admin') where.push('r.is_published = TRUE');
    // full=1: גם הרכיבים, בשביל החיפוש "מה יש לי במקרר" בתפריט
    const extra = req.query.full === '1' ? ', r.ingredients' : '';
    const sql = `SELECT ${LIST_COLUMNS}${extra}, COALESCE(c.sort_order, 100000) AS category_order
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

// GET /api/recipes/:id/pairings → מנות שהולכות טוב עם המנה הזו:
// מאותו אגף (בשרי עם בשרי ופרווה, חלבי עם חלבי ופרווה) ומקטגוריה אחרת.
// קודם מנות מאותו חדר וספיישל השף, ושאר הסדר מתחלף כל יום
router.get('/:id/pairings', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'מזהה לא תקין' });
  try {
    const base = await pool.query(
      `SELECT r.category, r.kashrut, r.area_slug, a.kashrut AS area_kashrut
       FROM recipes r LEFT JOIN areas a ON a.slug = r.area_slug WHERE r.id = $1`,
      [id],
    );
    const me = base.rows[0];
    if (!me) return res.status(404).json({ error: 'המנה לא נמצאה' });

    // מנה פרווה בחדר חלבי מתנהגת כחלבית (ובחדר בשרי – כבשרית)
    const side = me.kashrut === 'parve' && me.area_kashrut ? me.area_kashrut : me.kashrut;
    const allowed = { meat: ['meat', 'parve'], dairy: ['dairy', 'parve'], parve: ['meat', 'dairy', 'parve'] }[side] || ['parve'];
    // מנה שיש לה חדר: מציעים רק מנות מאותו חדר
    const sameRoom = '($3::text IS NULL OR r.area_slug = $3)';

    // 1. נבחר ידנית בניהול? מציגים את זה, בסדר שנבחר
    const manual = await pool.query(
      `SELECT ${LIST_COLUMNS}
       FROM recipe_pairings p JOIN recipes r ON r.id = p.paired_id ${RATINGS_JOIN}
       WHERE p.recipe_id = $1 AND r.kashrut = ANY($2) AND r.is_published AND ${sameRoom}
       ORDER BY p.sort_order`,
      [id, allowed, me.area_slug],
    );
    if (manual.rows.length) return res.json(manual.rows);

    // 2. המנה נבחרה ל"הולך טוב עם" של מנה אחרת? מציגים את המנה ההיא ואת שאר המנות שנבחרו איתה
    const group = await pool.query(
      `WITH owners AS (SELECT recipe_id AS id, 0 AS rank FROM recipe_pairings WHERE paired_id = $1),
            siblings AS (SELECT p.paired_id AS id, 1000 + p.sort_order AS rank
                         FROM recipe_pairings p JOIN owners o ON o.id = p.recipe_id
                         WHERE p.paired_id <> $1),
            picks AS (SELECT id, MIN(rank) AS rank FROM (SELECT * FROM owners UNION ALL SELECT * FROM siblings) x GROUP BY id)
       SELECT ${LIST_COLUMNS}
       FROM picks JOIN recipes r ON r.id = picks.id ${RATINGS_JOIN}
       WHERE r.kashrut = ANY($2) AND r.is_published AND ${sameRoom}
       ORDER BY picks.rank, r.title
       LIMIT 12`,
      [id, allowed, me.area_slug],
    );
    if (group.rows.length) {
      // מנה פרווה בלי חדר שנמצאת בכמה קבוצות: לא מערבבים בשרי וחלבי
      const first = group.rows.find((r) => r.kashrut !== 'parve')?.kashrut;
      return res.json(group.rows.filter((r) => r.kashrut === 'parve' || r.kashrut === first));
    }

    // 3. אוטומטי: מאותו חדר ואגף, מקטגוריה אחרת. ספיישל השף קודם, והסדר מתחלף כל יום
    const { rows } = await pool.query(
      `SELECT ${LIST_COLUMNS}
       FROM recipes r ${RATINGS_JOIN}
       WHERE r.id <> $1 AND r.kashrut = ANY($2) AND r.is_published AND ${sameRoom} AND r.category <> $4
       ORDER BY r.is_chef_selection DESC, md5(r.id::text || current_date::text)
       LIMIT 12`,
      [id, allowed, me.area_slug, me.category],
    );
    if (side !== 'parve' || me.area_slug) return res.json(rows);
    // פרווה בלי חדר: נשארים עם סוג אחד
    const first = rows.find((r) => r.kashrut !== 'parve')?.kashrut;
    return res.json(rows.filter((r) => r.kashrut === 'parve' || r.kashrut === first));
  } catch (err) {
    return next(err);
  }
});

// GET /api/recipes/:id
router.get('/:id', async (req, res, next) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: 'מזהה לא תקין' });
  try {
    const { rows } = await pool.query(
      `SELECT r.*, a.name_he AS area_name_he, a.name_en AS area_name_en, a.kashrut AS area_kashrut, c.id AS category_id
       FROM recipes r
       LEFT JOIN areas a ON a.slug = r.area_slug
       LEFT JOIN categories c ON c.name = r.category
       WHERE r.id = $1`,
      [id],
    );
    if (!rows[0] || (!rows[0].is_published && req.user?.role !== 'admin')) {
      return res.status(404).json({ error: 'המנה לא נמצאה' });
    }
    const pairs = await pool.query('SELECT paired_id FROM recipe_pairings WHERE recipe_id = $1 ORDER BY sort_order', [id]);
    res.json({ ...rows[0], pairing_ids: pairs.rows.map((p) => p.paired_id) });
  } catch (err) {
    next(err);
  }
});

// POST /api/recipes  (ניהול)
router.post('/', requireAdmin, async (req, res, next) => {
  const { value, error } = validateRecipe(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const roomError = (await checkRoomKashrut(value)) || (await checkPairings(value, null));
    if (roomError) return res.status(400).json({ error: roomError });
    await pool.query(ENSURE_CATEGORY, [value.category]);
    const { rows } = await pool.query(
      `INSERT INTO recipes (title, description, category, image_url, yield_text, prep_minutes, ingredients, steps,
                            is_chef_selection, area_slug, kashrut, is_published, prep_text)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [value.title, value.description, value.category, value.image_url, value.yield_text,
        value.prep_minutes, value.ingredients, value.steps, value.is_chef_selection, value.area_slug, value.kashrut, value.is_published, value.prep_text],
    );
    await savePairings(rows[0].id, value.pairing_ids);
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
    const roomError = (await checkRoomKashrut(value)) || (await checkPairings(value, id));
    if (roomError) return res.status(400).json({ error: roomError });
    await pool.query(ENSURE_CATEGORY, [value.category]);
    const { rows } = await pool.query(
      `UPDATE recipes SET title=$1, description=$2, category=$3, image_url=$4, yield_text=$5,
              prep_minutes=$6, ingredients=$7, steps=$8, is_chef_selection=$9, area_slug=$10, kashrut=$11, is_published=$12, prep_text=$13
       WHERE id=$14 RETURNING *`,
      [value.title, value.description, value.category, value.image_url, value.yield_text,
        value.prep_minutes, value.ingredients, value.steps, value.is_chef_selection, value.area_slug, value.kashrut, value.is_published, value.prep_text, id],
    );
    if (!rows[0]) return res.status(404).json({ error: 'המנה לא נמצאה' });
    await savePairings(id, value.pairing_ids);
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
