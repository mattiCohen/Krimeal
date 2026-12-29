import Link from 'next/link';
import { getCollections, imageSrc } from '@/lib/api';
import SectionTitle from '@/components/SectionTitle';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'תפריטים מיוחדים · KRIMEAL' };

export default async function CollectionsPage() {
  const collections = await getCollections();
  return (
    <section className="section">
      <div className="container">
        <SectionTitle
          eyebrow="SPECIAL MENUS"
          title="תפריטים מיוחדים"
          subtitle="אוספי מנות שהשפים הרכיבו לאירועים: שבת, חג, אירוח ועוד"
        />
        {collections.length ? (
          <div className="grid">
            {collections.map((c) => (
              <Link key={c.id} href={`/collections/${c.id}`} className="recipe-card collection-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageSrc(c.image_url)} alt="" className="recipe-card-img" loading="lazy" />
                <span className="recipe-card-title">{c.name}</span>
                <span className="recipe-card-desc">{c.description || `${c.recipe_count} מנות`}</span>
                <span className="card-rating">{c.recipe_count} מנות</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="empty">התפריטים המיוחדים עוד בהכנה.</p>
        )}
      </div>
    </section>
  );
}
