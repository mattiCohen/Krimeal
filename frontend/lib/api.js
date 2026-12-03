export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

// קריאה מצד השרת של Next.js, עם רענון כל דקה
export async function getJson(path, { fallback = null, revalidate = 60 } = {}) {
  try {
    const res = await fetch(`${API_URL}${path}`, { next: { revalidate } });
    if (res.status === 404) return null;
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
