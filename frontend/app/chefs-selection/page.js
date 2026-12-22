import RecipeCard from '@/components/RecipeCard';
import SectionTitle from '@/components/SectionTitle';
import { getRecipes } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'ספיישל השף · KRIMEAL' };

export default async function ChefsSelectionPage() {
  const recipes = await getRecipes('?chef=true');

  return (
    <section className="section">
      <div className="container" style={{ padding: 0 }}>
        <SectionTitle
          eyebrow="CHEF'S SPECIALS"
          title="ספיישל השף"
          subtitle="המנות שהשפים של הבית הכי גאים בהן: אלה שהיינו מגישים לאורחים שמגיעים אלינו בפעם הראשונה."
        />
        {recipes.length ? (
          <div className="grid">
            {recipes.map((r) => (
              <RecipeCard key={r.id} recipe={r} />
            ))}
          </div>
        ) : (
          <p className="empty">עוד לא נבחרו מנות. בעמוד הניהול מסמנים מנה כ&quot;ספיישל השף&quot;.</p>
        )}
      </div>
    </section>
  );
}
