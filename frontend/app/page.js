import Link from 'next/link';
import { Emblem, Wordmark } from '@/components/Logo';
import RecipeCard from '@/components/RecipeCard';
import SectionTitle from '@/components/SectionTitle';
import { getAreas, getRecipes, imageSrc } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [areas, recipes, chefPicks] = await Promise.all([
    getAreas(),
    getRecipes(),
    getRecipes('?chef=true'),
  ]);
  const preview = recipes.slice(0, 3);
  const chef = chefPicks[0];

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <Emblem width={130} />
          <Wordmark as="h1" className="wordmark-xl" />
          <p className="slogan">
            Moti. Mati. <span className="accent">Meal.</span>
          </p>
          <p className="est">EST. 2026</p>
          <div className="divider" />
          <p className="intro">
            ברוכים הבאים ל-KRIMEAL, מסעדת הבוטיק של משפחת קרימלובסקי. הכתובת: הבית שלנו. השפים: אנחנו.
            כל מנה בתפריט היא מתכון שאנחנו באמת אוהבים ומכינים בבית.
          </p>
          <Link href="/menu" className="btn btn-primary" style={{ marginTop: 14 }}>
            לתפריט
          </Link>
        </div>
      </section>

      <section className="section section-white" aria-labelledby="seating-title">
        <div className="container" style={{ padding: 0 }}>
          <SectionTitle eyebrow="SEATING" title="מקומות הישיבה" id="seating-title" />
          <div className="grid">
            {areas.map((area) => (
              <Link key={area.slug} href={`/areas/${area.slug}`} className="area">
                {area.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageSrc(area.image_url)} alt="" className="photo" />
                ) : (
                  <div className="photo">[תמונה של {area.name_he}]</div>
                )}
                <h3>{area.name_he}</h3>
                <p>{area.description}</p>
                <span className="area-more">לכל הפרטים ←</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="menu-title">
        <div className="container" style={{ padding: 0 }}>
          <SectionTitle
            eyebrow="THE MENU"
            title="התפריט"
            id="menu-title"
            subtitle="לחצו על מנה כדי לראות את המתכון המלא."
          />
          {preview.length ? (
            <div className="grid">
              {preview.map((r) => (
                <RecipeCard key={r.id} recipe={r} />
              ))}
            </div>
          ) : (
            <p className="empty">התפריט עוד בהכנה. המנות הראשונות יגיעו בקרוב.</p>
          )}
          <div className="center">
            <Link href="/menu" className="btn">
              לתפריט המלא
            </Link>
          </div>
        </div>
      </section>

      <section className="section chef-band" aria-labelledby="chef-title">
        <div className="container chef-inner" style={{ padding: 0 }}>
          {chef ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageSrc(chef.image_url)} alt={chef.title} className="chef-photo" />
          ) : (
            <div className="chef-photo">[תמונת המנה האהובה]</div>
          )}
          <div className="chef-text">
            <p className="eyebrow latin">CHEF&apos;S SPECIALS</p>
            <h2 id="chef-title">ספיישל השף</h2>
            {chef ? (
              <p>
                <Link href={`/menu/${chef.id}`}>{chef.title}</Link>
                {chef.description ? ` · ${chef.description}` : ''}
              </p>
            ) : null}
            <Link href="/chefs-selection" className="btn btn-light">
              לכל המנות המיוחדות
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
