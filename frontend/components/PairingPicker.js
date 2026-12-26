'use client';

import { useMemo, useState } from 'react';
import { imageSrc } from '@/lib/api';
import KashrutBadge from './KashrutBadge';

// בניהול: בחירה ידנית של "הולך טוב עם". רק מנות שמתאימות (בשרי/חלבי/פרווה)
export default function PairingPicker({ recipes, selfId, kashrut, value, onChange }) {
  const [query, setQuery] = useState('');

  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  const chosen = value.map((id) => byId.get(id)).filter(Boolean);

  // מנה פרווה: ברגע שנבחרה מנה חלבית, לא מציעים בשריות (ולהפך)
  const side =
    kashrut === 'meat' || kashrut === 'dairy'
      ? kashrut
      : chosen.find((r) => r.kashrut === 'meat' || r.kashrut === 'dairy')?.kashrut;

  const fits = (r) =>
    r.id !== selfId && !(side === 'meat' && r.kashrut === 'dairy') && !(side === 'dairy' && r.kashrut === 'meat');
  const options = recipes
    .filter((r) => fits(r) && !value.includes(r.id))
    .filter((r) => !query.trim() || r.title.includes(query.trim()) || r.category.includes(query.trim()));

  return (
    <fieldset className="pairing-picker">
      <legend>הולך טוב עם</legend>
      <p className="muted hint">
        {chosen.length
          ? `אלה המנות שיוצגו בדף המנה, בסדר הזה.${kashrut === 'parve' && side ? ` מוצגות רק מנות ${side === 'meat' ? 'בשריות' : 'חלביות'} ופרווה.` : ''}`
          : 'לא נבחרו מנות. אם המנה הזו נבחרה ל"הולך טוב עם" של מנה אחרת, יוצגו המנה ההיא והמנות שנבחרו איתה. אחרת האתר בוחר אוטומטית: מאותו אגף ומקטגוריה אחרת.'}
      </p>

      {chosen.length ? (
        <ul className="picked">
          {chosen.map((r, i) => (
            <li key={r.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageSrc(r.image_url)} alt="" />
              <span>{r.title}</span>
              <KashrutBadge value={r.kashrut} />
              {!fits(r) ? <span className="alert-inline">לא מתאים לבשרי/חלבי</span> : null}
              <span className="picked-actions">
                <button
                  type="button"
                  className="mini-btn"
                  disabled={i === 0}
                  aria-label={`להקדים את ${r.title}`}
                  onClick={() => {
                    const next = [...value];
                    [next[i - 1], next[i]] = [next[i], next[i - 1]];
                    onChange(next);
                  }}
                >
                  ▲
                </button>
                <button
                  type="button"
                  className="mini-btn"
                  aria-label={`להסיר את ${r.title}`}
                  onClick={() => onChange(value.filter((id) => id !== r.id))}
                >
                  ✕
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <input
        type="search"
        className="picker-search"
        placeholder="חיפוש מנה להוספה…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul className="picker-options">
        {options.slice(0, 40).map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onChange([...value, r.id])}>
              <span>+ {r.title}</span>
              <span className="muted">{r.category}</span>
              <KashrutBadge value={r.kashrut} />
            </button>
          </li>
        ))}
        {options.length === 0 ? <li className="muted">אין מנות מתאימות</li> : null}
      </ul>
      {chosen.length ? (
        <button type="button" className="btn btn-sm" onClick={() => onChange([])}>
          חזרה לבחירה אוטומטית
        </button>
      ) : null}
    </fieldset>
  );
}
