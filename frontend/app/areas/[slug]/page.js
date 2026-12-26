import Link from 'next/link';
import { notFound } from 'next/navigation';
import RecipeCard from '@/components/RecipeCard';
import { KASHRUT } from '@/lib/kashrut';
import { getArea, getAreas, getRecipes, imageSrc } from '@/lib/api';
import { inRoom, toRoom } from '@/lib/text';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const area = await getArea(slug);
  return { title: area ? `${area.name_he} · KRIMEAL` : 'KRIMEAL' };
}

export default async function AreaPage({ params }) {
  const { slug } = await params;
  const [area, allAreas, recipes] = await Promise.all([
    getArea(slug),
    getAreas(),
    getRecipes(`?area=${encodeURIComponent(slug)}`),
  ]);
  if (!area) notFound();

  const others = allAreas.filter((a) => a.slug !== area.slug);

  return (
    <>
      <section className="area-hero">
        {area.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageSrc(area.image_url)} alt="" className="area-hero-img" />
        ) : (
          <div className="area-hero-img area-hero-empty" />
        )}
        <div className="area-hero-text">
          <Link href="/areas" className="area-back">
            → כל מקומות הישיבה
          </Link>
          <p className="eyebrow latin">{area.name_en.toUpperCase()}</p>
          <h1>{area.name_he}</h1>
          {KASHRUT[area.kashrut]?.wing ? (
            <span className={`kosher kosher-${area.kashrut} wing-badge`}>{KASHRUT[area.kashrut].wing}</span>
          ) : null}
          {area.description ? <p className="area-hero-sub">{area.description}</p> : null}
        </div>
      </section>

      {area.about ? (
        <section className="section section-tight">
          <div className="area-about">{area.about}</div>
        </section>
      ) : null}

      <section className="section section-white" aria-labelledby="gallery-title">
        <div className="container" style={{ padding: 0 }}>
          <div className="section-title">
            <h2 id="gallery-title">מבט מקרוב</h2>
          </div>
          {area.images.length ? (
            <div className="gallery">
              {area.images.map((img) => (
                <figure key={img.id} className="gallery-item">
                  {/* לחיצה פותחת את התמונה המלאה */}
                  <a href={imageSrc(img.image_url)} target="_blank" rel="noreferrer" className="gallery-link">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageSrc(img.image_url)} alt={img.caption || area.name_he} loading="lazy" />
                  </a>
                  {img.caption ? <figcaption>{img.caption}</figcaption> : null}
                </figure>
              ))}
            </div>
          ) : (
            <p className="empty">התמונות של {area.name_he} יגיעו בקרוב.</p>
          )}
        </div>
      </section>

      <section className="section" aria-labelledby="area-menu-title">
        <div className="container" style={{ padding: 0 }}>
          <div className="section-title">
            <h2 id="area-menu-title">מה מגישים {inRoom(area.name_he)}</h2>
          </div>
          {recipes.length ? (
            <div className="grid">
              {recipes.map((r) => (
                <RecipeCard key={r.id} recipe={r} />
              ))}
            </div>
          ) : (
            <p className="empty">עוד אין מנות ששייכות {toRoom(area.name_he)}. אפשר לשייך מנה לחדר בעמוד הניהול.</p>
          )}
        </div>
      </section>

      {others.length ? (
        <section className="section section-white section-tight" aria-label="מקומות ישיבה נוספים">
          <div className="other-areas">
            <span className="muted">מקומות ישיבה נוספים:</span>
            {others.map((a) => (
              <Link key={a.slug} href={`/areas/${a.slug}`} className="btn">
                {a.name_he}
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
