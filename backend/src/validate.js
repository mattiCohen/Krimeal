// בדיקת קלט של מתכון. מחזיר { value } או { error }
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
  if (!imageUrl) return { error: 'לכל מנה בתפריט חייבת להיות תמונה' };
  if (!/^(https?:\/\/\S+|\/uploads\/[\w.-]+)$/i.test(imageUrl)) return { error: 'כתובת התמונה לא תקינה' };

  const ingredients = cleanStringArray(body.ingredients ?? []);
  const steps = cleanStringArray(body.steps ?? []);
  if (!ingredients || !steps) return { error: 'רכיבים ושלבים צריכים להיות רשימה' };

  const servings = optionalInt(body.servings, 1);
  const prepMinutes = optionalInt(body.prep_minutes, 0);
  if (Number.isNaN(servings) || Number.isNaN(prepMinutes)) {
    return { error: 'מספר מנות וזמן הכנה צריכים להיות מספרים שלמים' };
  }

  return {
    value: {
      title,
      description: typeof body.description === 'string' ? body.description.trim() : '',
      category: typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'מנות עיקריות',
      image_url: imageUrl,
      servings,
      prep_minutes: prepMinutes,
      ingredients,
      steps,
      is_chef_selection: Boolean(body.is_chef_selection),
    },
  };
}

module.exports = { validateRecipe };
