import { getAreas, getCategories, getRecipes } from '@/lib/api';
import MenuBrowser from '@/components/MenuBrowser';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'התפריט · KRIMEAL' };

export default async function MenuPage() {
  const [recipes, categories, areas] = await Promise.all([getRecipes('?full=1'), getCategories(), getAreas()]);

  // כל הקטגוריות לפי סדר התפריט, גם ריקות
  const sections = categories.map((c) => ({
    id: `cat-${c.id}`,
    title: c.name,
    items: recipes.filter((r) => r.category === c.name),
  }));
  // מנה עם קטגוריה שלא ברשימה (לא אמור לקרות) מופיעה בסוף
  const known = new Set(categories.map((c) => c.name));
  const other = recipes.filter((r) => !known.has(r.category));
  if (other.length) sections.push({ id: 'cat-other', title: 'עוד מנות', items: other });

  const specials = recipes.filter((r) => r.is_chef_selection);
  const all = [{ id: 'specials', title: 'ספיישל השף', items: specials }, ...sections];

  return (
    <>
      <section className="menu-head">
        <p className="eyebrow latin">THE MENU</p>
        <h1>התפריט</h1>
        <p className="section-subtitle">כל מנה כאן היא מתכון של הבית. לחצו על מנה כדי לראות את המתכון המלא.</p>
      </section>

      <MenuBrowser recipes={recipes} sections={all} areas={areas} />
    </>
  );
}
