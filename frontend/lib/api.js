// כתובת השרת כפי שהדפדפן רואה אותו (נקבעת בזמן ה-build, ב-next.config.mjs).
// ריק = אותה כתובת של האתר, והבקשות מועברות לשרת (בענן)
export const API_URL = process.env.KRIMEAL_BROWSER_API ?? 'http://localhost:8081';

// כתובת השרת מתוך השרת של Next.js. ב-Docker זה שם השירות ברשת הפנימית
const SERVER_API_URL = process.env.API_URL_INTERNAL || process.env.API_ORIGIN || API_URL;

// תמונות שנשמרו מקומית נשמרות כ-/uploads/... ומוגשות מהשרת
export function imageSrc(url) {
  if (!url) return '';
  return url.startsWith('/') ? `${API_URL}${url}` : url;
}

// קריאה מצד השרת של Next.js. תמיד טרי, כדי שמנה חדשה תופיע מיד
export async function getJson(path, { fallback = null } = {}) {
  try {
    const res = await fetch(`${SERVER_API_URL}${path}`, { cache: 'no-store' });
    if (res.status === 404 || res.status === 400) return null;
    if (!res.ok) throw new Error(`API ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(`Failed to load ${path}:`, err.message);
    return fallback;
  }
}

export const getRecipes = (query = '') => getJson(`/api/recipes${query}`, { fallback: [] });
export const getRecipe = (id) => getJson(`/api/recipes/${encodeURIComponent(id)}`);
export const getAreas = () => getJson('/api/areas', { fallback: [] });
export const getArea = (slug) => getJson(`/api/areas/${encodeURIComponent(slug)}`);
export const getCategories = () => getJson('/api/categories', { fallback: [] });
