import Link from 'next/link';
import { Emblem, Wordmark } from '@/components/Logo';
import AreaCard from '@/components/AreaCard';
import RecipeCard from '@/components/RecipeCard';
import SectionTitle from '@/components/SectionTitle';
import { getAreas, getCollections, getRecipes, imageSrc } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [areas, recipes, chefPicks, collections] = await Promise.all([
    getAreas(),
    getRecipes(),
    getRecipes('?chef=true'),
    getCollections(),
  ]);
  const preview = recipes.slice(0, 3);
  // "חדש בתפריט": תמיד 3 המנות האחרונות שנוספו (התווית "חדש" רק על מנות מהשבוע האחרון)
  const latest = [...recipes].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 3);
  // כל יום מנה אחרת מספיישל השף (היום מתחלף בחצות לפי שעון ישראל)
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
  const dayNumber = Math.floor(Date.parse(`${today}T00:00:00Z`) / 86400000);
  const chef = chefPicks.length ? chefPicks[dayNumber % chefPicks.length] : null;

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
            ברוכים הבאים ל-KRIMEAL, מסעדת הבוטיק של משפחת קרימלובסקי. הכתובת: הבית שלנו בבית שמש. השפים: אנחנו.
            כל מנה בתפריט היא מתכון שאנחנו באמת אוהבים ומכינים בבית.
          </p>
          <Link href="/menu" className="btn btn-primary" style={{ marginTop: 14 }}>
            לתפריט
          </Link>
        </div>
      </section>

      {latest.length ? (
        <section className="section" aria-labelledby="new-title">
          <div className="container" style={{ padding: 0 }}>
            <SectionTitle eyebrow="WHAT'S NEW" title="חדש בתפריט" id="new-title" subtitle="המנות האחרונות שעלו לתפריט" />
            <div className="grid">
              {latest.map((r) => (
                <RecipeCard key={r.id} recipe={r} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {collections.length ? (
        <section className="section section-white" aria-labelledby="special-title">
          <div className="container" style={{ padding: 0 }}>
            <SectionTitle
              eyebrow="SPECIAL MENUS"
              title="תפריטים מיוחדים"
              id="special-title"
              subtitle="אוספי מנות שהשפים הרכיבו לשבת, לחג ולאירוח"
            />
            <div className="grid">
              {collections.slice(0, 3).map((c) => (
                <Link key={c.id} href={`/collections/${c.id}`} className="recipe-card collection-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageSrc(c.image_url)} alt="" className="recipe-card-img" loading="lazy" />
                  <span className="recipe-card-title">{c.name}</span>
                  <span className="recipe-card-desc">{c.description || ''}</span>
                  <span className="card-rating">{c.recipe_count} מנות</span>
                </Link>
              ))}
            </div>
            {collections.length > 3 ? (
              <div className="center">
                <Link href="/collections" className="btn">
                  לכל התפריטים המיוחדים
                </Link>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="section" aria-labelledby="seating-title">
        <div className="container" style={{ padding: 0 }}>
          <SectionTitle eyebrow="SEATING" title="מקומות הישיבה" id="seating-title" />
          <div className="grid">
            {areas.map((area) => (
              <AreaCard key={area.slug} area={area} />
            ))}
          </div>
        </div>
      </section>

      <section className="section section-white" aria-labelledby="menu-title">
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
