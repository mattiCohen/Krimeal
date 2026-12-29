// כתובת השרת כפי שהדפדפן רואה אותו (נקבעת בזמן ה-build, ב-next.config.mjs).
// ריק = אותה כתובת של האתר, והבקשות מועברות לשרת (בענן)
export const API_URL = process.env.KRIMEAL_BROWSER_API ?? 'http://localhost:8081';

// כתובת השרת מתוך השרת של Next.js. ב-Docker זה שם השירות ברשת הפנימית
const SERVER_API_URL = process.env.API_URL_INTERNAL || process.env.API_ORIGIN || API_URL;

// תמונת ברירת מחדל למנה בלי תמונה: פעמון ההגשה של KRIMEAL על רקע בהיר
const PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
<rect width="400" height="300" fill="#e9eef2"/>
<g fill="none" stroke="#7f97ab" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
<path d="M110 190a90 90 0 0 1 180 0"/><path d="M90 192h220"/><path d="M200 100v-12"/><circle cx="200" cy="82" r="7"/>
<path d="M150 150a55 55 0 0 1 30-22" stroke-width="4" opacity=".6"/></g>
<text x="200" y="245" text-anchor="middle" font-family="Heebo, Arial, sans-serif" font-size="22" fill="#5f7a90">תמונה בקרוב</text>
</svg>`;
export const PLACEHOLDER_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PLACEHOLDER_SVG)}`;

// תמונות שנשמרו מקומית נשמרות כ-/uploads/... ומוגשות מהשרת. בלי תמונה – ברירת מחדל
export function imageSrc(url) {
  if (!url) return PLACEHOLDER_IMAGE;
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
export const getCollections = () => getJson('/api/collections', { fallback: [] });
export const getCollection = (id) => getJson(`/api/collections/${encodeURIComponent(id)}`);
