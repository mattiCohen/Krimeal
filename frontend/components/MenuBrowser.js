'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { imageSrc } from '@/lib/api';
import { isNew } from '@/lib/fresh';
import HeartButton from './HeartButton';
import KashrutBadge from './KashrutBadge';
import { ClockIcon } from './Icons';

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
            {isNew(recipe.created_at) ? <span className="new-mark">חדש</span> : null}
            {recipe.is_chef_selection ? <span className="chef-mark">ספיישל השף</span> : null}
          </span>
          {recipe.description ? <span className="menu-item-desc">{recipe.description}</span> : null}
          {recipe.prep_text ? <span className="menu-item-time"><ClockIcon size={15} /> {recipe.prep_text}</span> : null}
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

const TIMES = [
  ['', 'כל זמן הכנה'],
  ['30', 'עד חצי שעה'],
  ['60', 'עד שעה'],
  ['120', 'עד שעתיים'],
];

const words = (text) =>
  text
    .split(/[,،\n]+/)
    .map((w) => w.trim())
    .filter(Boolean);

// התפריט, עם חיפוש וסינון: שם, בשרי/חלבי/פרווה, חדר, זמן הכנה, ומה יש לי במקרר
export default function MenuBrowser({ recipes, sections, areas }) {
  const [q, setQ] = useState('');
  const [kashrut, setKashrut] = useState('');
  const [area, setArea] = useState('');
  const [maxTime, setMaxTime] = useState('');
  const [fridge, setFridge] = useState('');
  const [open, setOpen] = useState(false);

  const active = q.trim() || kashrut || area || maxTime || fridge.trim();

  const results = useMemo(() => {
    if (!active) return [];
    const text = q.trim();
    const have = words(fridge);
    return recipes.filter((r) => {
      if (text && !`${r.title} ${r.description || ''} ${r.category}`.includes(text)) return false;
      if (kashrut && r.kashrut !== kashrut) return false;
      if (area && r.area_slug !== area) return false;
      if (maxTime && !(r.prep_minutes && r.prep_minutes <= Number(maxTime))) return false;
      if (have.length) {
        const ing = (r.ingredients || []).join(' ');
        if (!have.every((w) => ing.includes(w))) return false;
      }
      return true;
    });
  }, [active, q, kashrut, area, maxTime, fridge, recipes]);

  const clear = () => {
    setQ('');
    setKashrut('');
    setArea('');
    setMaxTime('');
    setFridge('');
  };

  return (
    <>
      <div className="menu-search">
        <div className="menu-search-row">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="חיפוש מנה…"
            aria-label="חיפוש מנה"
            className="picker-search"
          />
          <button type="button" className="btn btn-sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? 'פחות אפשרויות' : 'סינון'}
          </button>
        </div>
        {open ? (
          <div className="menu-filters">
            <div className="chips" role="group" aria-label="בשרי, חלבי או פרווה">
              {[
                ['', 'הכול'],
                ['meat', 'בשרי'],
                ['dairy', 'חלבי'],
                ['parve', 'פרווה'],
              ].map(([v, label]) => (
                <button key={v} type="button" className={kashrut === v ? 'chip is-on' : 'chip'} aria-pressed={kashrut === v} onClick={() => setKashrut(v)}>
                  {label}
                </button>
              ))}
            </div>
            <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="מקום ישיבה">
              <option value="">כל מקומות הישיבה</option>
              {areas.map((a) => (
                <option key={a.slug} value={a.slug}>
                  {a.name_he}
                </option>
              ))}
            </select>
            <select value={maxTime} onChange={(e) => setMaxTime(e.target.value)} aria-label="זמן הכנה">
              {TIMES.map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
            <input
              value={fridge}
              onChange={(e) => setFridge(e.target.value)}
              placeholder="מה יש לי במקרר? למשל: ביצים, גבינה"
              aria-label="מה יש לי במקרר"
              className="picker-search fridge"
            />
          </div>
        ) : null}
      </div>

      {active ? (
        <div className="menu-sheet">
          <section className="menu-section" aria-live="polite">
            <h2 className="menu-section-title">
              <span>{results.length ? `נמצאו ${results.length} מנות` : 'לא נמצאו מנות'}</span>
            </h2>
            {results.length ? (
              <ul className="menu-list">
                {results.map((r) => (
                  <MenuItem key={r.id} recipe={r} />
                ))}
              </ul>
            ) : (
              <p className="menu-empty">נסו לחפש משהו אחר או להוריד חלק מהסינונים.</p>
            )}
            <div className="center">
              <button type="button" className="btn" onClick={clear}>
                ניקוי החיפוש
              </button>
            </div>
          </section>
        </div>
      ) : (
        <>
          <nav className="menu-bar" aria-label="קטגוריות בתפריט">
            <div className="menu-bar-inner">
              {sections.map((s) => (
                <a key={s.id} href={`#${s.id}`} className={s.id === 'specials' ? 'is-special' : undefined}>
                  {s.title}
                </a>
              ))}
            </div>
          </nav>
          <div className="menu-sheet">
            {sections.map((s) => (
              <MenuSection key={s.id} id={s.id} title={s.title} items={s.items} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
