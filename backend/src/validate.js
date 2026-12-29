// בדיקות קלט. validateRecipe מחזיר { value } או { error }
const { parsePrepMinutes } = require('./prepTime');

const IMAGE_URL = /^(https?:\/\/\S+|\/uploads\/[\w.-]+)$/i;
const AREA_SLUG = /^[a-z][a-z0-9-]{0,39}$/;

function isImageUrl(url) {
  return IMAGE_URL.test(url);
}

function cleanStringArray(value) {
  if (!Array.isArray(value)) return null;
  return value.map((s) => String(s).trim()).filter(Boolean);
}

function optionalInt(value, min) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= min ? n : NaN;
}

function validateRecipe(body) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const imageUrl = typeof body.image_url === 'string' ? body.image_url.trim() : '';

  if (!title) return { error: 'חסר שם למנה' };
  // תמונה לא חובה: בלי תמונה מוצגת תמונת ברירת מחדל
  if (imageUrl && !isImageUrl(imageUrl)) return { error: 'כתובת התמונה לא תקינה' };

  const ingredients = cleanStringArray(body.ingredients ?? []);
  const steps = cleanStringArray(body.steps ?? []);
  if (!ingredients || !steps) return { error: 'רכיבים ושלבים צריכים להיות רשימה' };

  // זמן הכנה: טקסט חופשי ("5 שעות", "לילה במקרר"). המספר בדקות משמש לסינון בתפריט
  const prepText = typeof body.prep_text === 'string' ? body.prep_text.trim().slice(0, 60) : '';
  const prepMinutes = prepText ? parsePrepMinutes(prepText) : optionalInt(body.prep_minutes, 0);
  if (Number.isNaN(prepMinutes)) return { error: 'זמן ההכנה לא תקין' };
  const yieldText = typeof body.yield_text === 'string' ? body.yield_text.trim().slice(0, 80) : '';

  const areaSlug = typeof body.area_slug === 'string' && body.area_slug.trim() ? body.area_slug.trim() : null;
  if (areaSlug && !AREA_SLUG.test(areaSlug)) return { error: 'החדר שנבחר לא תקין' };

  const kashrut = ['meat', 'dairy', 'parve'].includes(body.kashrut) ? body.kashrut : null;
  if (!kashrut) return { error: 'בחרו אם המנה בשרית, חלבית או פרווה' };

  // "הולך טוב עם" ידני: רשימת מזהי מנות (ריקה = אוטומטי)
  let pairingIds = [];
  if (body.pairing_ids !== undefined) {
    if (!Array.isArray(body.pairing_ids) || body.pairing_ids.length > 24) return { error: 'רשימת "הולך טוב עם" לא תקינה' };
    pairingIds = [...new Set(body.pairing_ids.map(Number))];
    if (pairingIds.some((n) => !Number.isInteger(n) || n <= 0)) return { error: 'רשימת "הולך טוב עם" לא תקינה' };
  }

  return {
    value: {
      title,
      description: typeof body.description === 'string' ? body.description.trim() : '',
      category: typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'עיקריות',
      image_url: imageUrl || null,
      is_published: body.is_published !== false,
      yield_text: yieldText,
      prep_minutes: prepMinutes,
      prep_text: prepText,
      ingredients,
      steps,
      is_chef_selection: Boolean(body.is_chef_selection),
      area_slug: areaSlug,
      kashrut,
      pairing_ids: pairingIds,
    },
  };
}

module.exports = { validateRecipe, isImageUrl };
