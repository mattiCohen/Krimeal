'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { API_URL, imageSrc } from '@/lib/api';
import KashrutBadge from './KashrutBadge';

// "הולך טוב עם": שורת מנות שזזה לבד. עוצרת כשמצביעים עליה או נוגעים בה
export default function Pairings({ recipeId }) {
  const [items, setItems] = useState(null);

  useEffect(() => {
    fetch(`${API_URL}/api/recipes/${recipeId}/pairings`)
      .then((res) => (res.ok ? res.json() : []))
      .then(setItems)
      .catch((err) => {
        console.error('[KRIMEAL] טעינת "הולך טוב עם" נכשלה', err);
        setItems([]);
      });
  }, [recipeId]);

  if (!items || items.length === 0) return null;

  // כשיש מעט מנות הן חוזרות על עצמן, כדי שהשורה תמיד תהיה מלאה ותזוז
  const base = [];
  while (base.length < 8) base.push(...items);
  const loop = [...base, ...base];
  const moving = true;
  const seconds = Math.max(20, base.length * 5);

  return (
    <section className="pairings" aria-labelledby="pairings-title">
      <h2 id="pairings-title">הולך טוב עם</h2>
      <p className="muted pairings-sub">מנות מהתפריט שהשפים ממליצים להגיש לצד המנה הזו</p>
      <div className={moving ? 'pairings-viewport is-moving' : 'pairings-viewport'}>
        <ul className="pairings-track" style={moving ? { animationDuration: `${seconds}s` } : undefined}>
          {loop.map((r, i) => (
            <li key={`${r.id}-${i}`} aria-hidden={i >= items.length ? 'true' : undefined}>
              <Link href={`/menu/${r.id}`} className="pairing" tabIndex={i >= items.length ? -1 : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageSrc(r.image_url)} alt="" loading="lazy" />
                <span className="pairing-title">{r.title}</span>
                <span className="pairing-meta">
                  <span>{r.category}</span>
                  <KashrutBadge value={r.kashrut} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
