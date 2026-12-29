'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { imageSrc } from '@/lib/api';
import { isNew } from '@/lib/fresh';
import HeartButton from './HeartButton';
import KashrutBadge from './KashrutBadge';
import { ClockIcon } from './Icons';
import Select from './Select';

function MenuItem({ recipe, fridgeTotal = 0 }) {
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
          {fridgeTotal ? (
            <span className="fridge-hits">
              יש לכם {recipe.fridgeHits} מתוך {fridgeTotal} הרכיבים שכתבתם
            </span>
          ) : null}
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

// "ביצים" ו"ביצה" נחשבים אותו רכיב: מורידים סיומות של רבים ונקבה
const stem = (w) => {
  const s = w.trim().replace(/^ה(?=\S{3,})/, '');
  return s.length > 3 ? s.replace(/(ים|ות|ה|ת)$/, '') : s;
};

// התפריט, עם חיפוש וסינון: שם, בשרי/חלבי/פרווה, חדר, זמן הכנה, ומה יש לי במקרר
export default function MenuBrowser({ recipes, sections, areas }) {
  const [q, setQ] = useState('');
  const [kashrut, setKashrut] = useState('');
  const [area, setArea] = useState('');
  const [maxTime, setMaxTime] = useState('');
  const [fridge, setFridge] = useState([]); // הרכיבים שיש לי
  const [fridgeText, setFridgeText] = useState('');
  const [open, setOpen] = useState(false);

  const active = q.trim() || kashrut || area || maxTime || fridge.length;

  // מוסיף רכיב (או כמה, מופרדים בפסיק)
  const addFridge = (text) => {
    const items = text.split(/[,،\n]+/).map((w) => w.trim()).filter(Boolean);
    if (items.length) setFridge((list) => [...new Set([...list, ...items])]);
    setFridgeText('');
  };

  const results = useMemo(() => {
    if (!active) return [];
    const text = q.trim();
    const have = fridge.map(stem);
    const matches = (r) => {
      const ing = (r.ingredients || []).join(' ');
      return have.filter((w) => ing.includes(w)).length;
    };
    return recipes
      .filter((r) => {
      if (text && !`${r.title} ${r.description || ''} ${r.category}`.includes(text)) return false;
      if (kashrut && r.kashrut !== kashrut) return false;
      if (area && r.area_slug !== area) return false;
      if (maxTime && !(r.prep_minutes && r.prep_minutes <= Number(maxTime))) return false;
      // מנות שיש בהן לפחות רכיב אחד ממה שיש לי, קודם אלה שמשתמשות בהכי הרבה
      if (have.length && !matches(r)) return false;
      return true;
      })
      .map((r) => ({ ...r, fridgeHits: have.length ? matches(r) : 0 }))
      .sort((a, b) => b.fridgeHits - a.fridgeHits);
  }, [active, q, kashrut, area, maxTime, fridge, recipes]);

  const clear = () => {
    setQ('');
    setKashrut('');
    setArea('');
    setMaxTime('');
    setFridge([]);
    setFridgeText('');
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
            <Select
              label="מקום ישיבה"
              value={area}
              onChange={setArea}
              options={[{ value: '', label: 'כל מקומות הישיבה' }, ...areas.map((a) => ({ value: a.slug, label: a.name_he }))]}
            />
            <Select label="זמן הכנה" value={maxTime} onChange={setMaxTime} options={TIMES.map(([v, label]) => ({ value: v, label }))} />
            <div className="fridge">
              <div className="fridge-box">
                {fridge.map((item) => (
                  <span key={item} className="fridge-chip">
                    {item}
                    <button type="button" aria-label={`להסיר את ${item}`} onClick={() => setFridge((l) => l.filter((x) => x !== item))}>
                      ×
                    </button>
                  </span>
                ))}
                <input
                  value={fridgeText}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (/[,،]/.test(v)) addFridge(v);
                    else setFridgeText(v);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addFridge(fridgeText);
                    } else if (e.key === 'Backspace' && !fridgeText && fridge.length) {
                      setFridge((l) => l.slice(0, -1));
                    }
                  }}
                  onBlur={() => fridgeText.trim() && addFridge(fridgeText)}
                  placeholder={fridge.length ? 'עוד רכיב…' : 'מה יש לי במקרר? כתבו רכיב ולחצו Enter'}
                  aria-label="מה יש לי במקרר"
                />
              </div>
              <span className="muted hint">אפשר להוסיף כמה רכיבים. המנות שמשתמשות בהכי הרבה מהם יופיעו ראשונות</span>
            </div>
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
                  <MenuItem key={r.id} recipe={r} fridgeTotal={fridge.length} />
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
