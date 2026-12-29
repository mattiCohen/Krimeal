// רשימת הקניות נשמרת בדפדפן של כל גולש (לא בשרת)
const KEY = 'krimeal-shopping';
export const SHOPPING_EVENT = 'krimeal-shopping-changed';

export function readList() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function writeList(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* אין גישה לאחסון */
  }
  window.dispatchEvent(new Event(SHOPPING_EVENT));
}

// מוסיף מתכון (או מחליף אם כבר ברשימה, למשל בכמות אחרת)
export function addRecipe({ recipeId, title, factor, items }) {
  const list = readList().filter((r) => r.recipeId !== recipeId);
  list.push({ recipeId, title, factor, items: items.map((text) => ({ text, done: false })) });
  writeList(list);
}

export function countItems(list) {
  return list.reduce((n, r) => n + r.items.filter((i) => !i.done).length, 0);
}

export function listAsText(list) {
  return list
    .map((r) => `*${r.title}*${r.factor !== 1 ? ` (×${r.factor})` : ''}\n${r.items.filter((i) => !i.done).map((i) => `• ${i.text}`).join('\n')}`)
    .join('\n\n');
}
