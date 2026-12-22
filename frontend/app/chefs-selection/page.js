import RecipeCard from '@/components/RecipeCard';
import SectionTitle from '@/components/SectionTitle';
import { getRecipes } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const metadata = { title: "Chef's Selection · KRIMEAL" };

export default async function ChefsSelectionPage() {
  const recipes = await getRecipes('?chef=true');

  return (
    <section className="section">
      <div className="container" style={{ padding: 0 }}>
        <SectionTitle eyebrow="CHEF'S SELECTION" title="המנות האהובות עלינו במיוחד" />
        {recipes.length ? (
          <div className="grid">
            {recipes.map((r) => (
              <RecipeCard key={r.id} recipe={r} />
            ))}
          </div>
        ) : (
          <p className="empty">עוד לא נבחרו מנות. אפשר לסמן מנה כבחירת השף בעמוד הניהול.</p>
        )}
      </div>
    </section>
  );
}
