import Link from 'next/link';
import { getCategories, getRecipes, imageSrc } from '@/lib/api';
import HeartButton from '@/components/HeartButton';
import KashrutBadge from '@/components/KashrutBadge';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'התפריט · KRIMEAL' };

function MenuItem({ recipe }) {
  return (
    <li className="menu-li">
      <Link href={`/menu/${recipe.id}`} className="menu-item">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageSrc(recipe.image_url)} alt="" className="menu-item-img" loading="lazy" />
        <span className="menu-item-text">
          <span className="menu-item-name">
            {recipe.title}
            <KashrutBadge value={recipe.kashrut} />
            {recipe.is_chef_selection ? <span className="chef-mark">ספיישל השף</span> : null}
          </span>
          {recipe.description ? <span className="menu-item-desc">{recipe.description}</span> : null}
        </span>
      </Link>
      <HeartButton recipeId={recipe.id} title={recipe.title} className="heart-on-menu" />
    </li>
  );
}

function MenuSection({ id, title, items }) {
  return (
    <section id={id} className="menu-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="menu-section-title">
        <span>{title}</span>
      </h2>
      {items.length ? (
        <ul className="menu-list">
          {items.map((r) => (
            <MenuItem key={r.id} recipe={r} />
          ))}
        </ul>
      ) : (
        <p className="menu-empty">המנות של הקטגוריה הזו עוד בהכנה.</p>
      )}
    </section>
  );
}

export default async function MenuPage() {
  const [recipes, categories] = await Promise.all([getRecipes(), getCategories()]);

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

      <nav className="menu-bar" aria-label="קטגוריות בתפריט">
        <div className="menu-bar-inner">
          {all.map((s) => (
            <a key={s.id} href={`#${s.id}`} className={s.id === 'specials' ? 'is-special' : undefined}>
              {s.title}
            </a>
          ))}
        </div>
      </nav>

      <div className="menu-sheet">
        {all.map((s) => (
          <MenuSection key={s.id} id={s.id} title={s.title} items={s.items} />
        ))}
      </div>
    </>
  );
}
