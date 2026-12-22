import RecipeCard from '@/components/RecipeCard';
import SectionTitle from '@/components/SectionTitle';
import { getRecipes } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'The Menu · KRIMEAL' };

export default async function MenuPage() {
  const recipes = await getRecipes();

  const byCategory = recipes.reduce((acc, r) => {
    (acc[r.category] ||= []).push(r);
    return acc;
  }, {});

  return (
    <section className="section">
      <div className="container" style={{ padding: 0 }}>
        <SectionTitle eyebrow="THE MENU" title="התפריט" subtitle="כל מנה כאן היא מתכון של הבית." />
        {recipes.length === 0 ? (
          <p className="empty">התפריט עוד בהכנה. המנות הראשונות יגיעו בקרוב.</p>
        ) : (
          Object.entries(byCategory).map(([category, items]) => (
            <div key={category} className="category">
              <h3>{category}</h3>
              <div className="grid">
                {items.map((r) => (
                  <RecipeCard key={r.id} recipe={r} />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
