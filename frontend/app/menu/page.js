import Link from 'next/link';
import { getCategories, getRecipes, imageSrc } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'התפריט · KRIMEAL' };

function MenuItem({ recipe }) {
  return (
    <li>
      <Link href={`/menu/${recipe.id}`} className="menu-item">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc(recipe.image_url)} alt="" className="menu-item-img" loading="lazy" />
        <span className="menu-item-text">
          <span className="menu-item-name">
            {recipe.title}
            {recipe.is_chef_selection ? <span className="chef-mark">ספיישל השף</span> : null}
          </span>
          {recipe.description ? <span className="menu-item-desc">{recipe.description}</span> : null}
        </span>
      </Link>
    </li>
  );
}

export default async function MenuPage() {
  const [recipes, categories] = await Promise.all([getRecipes(), getCategories()]);

  // רק קטגוריות שיש בהן מנות, לפי סדר התפריט (המתכונים כבר ממוינים כך מהשרת)
  const sections = [];
  const byName = new Map();
  for (const r of recipes) {
    if (!byName.has(r.category)) {
      const section = { name: r.category, items: [] };
      byName.set(r.category, section);
      sections.push(section);
    }
    byName.get(r.category).items.push(r);
  }
  const specials = recipes.filter((r) => r.is_chef_selection);
  const anchors = [
    ...(specials.length ? [{ id: 'specials', name: 'ספיישל השף' }] : []),
    ...sections.map((s) => ({ id: `cat-${categories.find((c) => c.name === s.name)?.id ?? s.name}`, name: s.name })),
  ];

  return (
    <>
      <section className="menu-head">
        <p className="eyebrow latin">THE MENU</p>
        <h1>התפריט</h1>
        <p className="section-subtitle">כל מנה כאן היא מתכון של הבית. לחצו על מנה כדי לראות את המתכון המלא.</p>
      </section>

      {recipes.length === 0 ? (
        <p className="empty" style={{ paddingBottom: 88 }}>
          התפריט עוד בהכנה. המנות הראשונות יגיעו בקרוב.
        </p>
      ) : (
        <>
          <nav className="menu-bar" aria-label="קטגוריות בתפריט">
            <div className="menu-bar-inner">
              {anchors.map((a) => (
                <a key={a.id} href={`#${a.id}`} className={a.id === 'specials' ? 'is-special' : undefined}>
                  {a.name}
                </a>
              ))}
            </div>
          </nav>

          <div className="menu-sheet">
            {specials.length ? (
              <section id="specials" className="menu-section" aria-labelledby="specials-title">
                <h2 id="specials-title" className="menu-section-title">
                  <span>ספיישל השף</span>
                </h2>
                <ul className="menu-list">
                  {specials.map((r) => (
                    <MenuItem key={r.id} recipe={r} />
                  ))}
                </ul>
              </section>
            ) : null}

            {sections.map((s, i) => {
              const id = anchors[i + (specials.length ? 1 : 0)].id;
              return (
                <section key={s.name} id={id} className="menu-section" aria-labelledby={`${id}-title`}>
                  <h2 id={`${id}-title`} className="menu-section-title">
                    <span>{s.name}</span>
                  </h2>
                  <ul className="menu-list">
                    {s.items.map((r) => (
                      <MenuItem key={r.id} recipe={r} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
