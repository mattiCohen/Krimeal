import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCollection } from '@/lib/api';
import RecipeCard from '@/components/RecipeCard';
import SectionTitle from '@/components/SectionTitle';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const c = await getCollection(id);
  return { title: c ? `${c.name} · KRIMEAL` : 'KRIMEAL' };
}

export default async function CollectionPage({ params }) {
  const { id } = await params;
  const c = await getCollection(id);
  if (!c) notFound();
  return (
    <section className="section">
      <div className="container">
        <Link href="/collections" className="back-link">
          → לכל התפריטים המיוחדים
        </Link>
        <SectionTitle eyebrow="SPECIAL MENU" title={c.name} subtitle={c.description || undefined} />
        {c.recipes.length ? (
          <div className="grid">
            {c.recipes.map((r) => (
              <RecipeCard key={r.id} recipe={r} />
            ))}
          </div>
        ) : (
          <p className="empty">המנות של התפריט הזה עוד בהכנה.</p>
        )}
      </div>
    </section>
  );
}
