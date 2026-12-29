'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import SectionTitle from '@/components/SectionTitle';
import { countItems, listAsText, readList, SHOPPING_EVENT, writeList } from '@/lib/shopping';

export default function ShoppingListPage() {
  const [list, setList] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const sync = () => setList(readList());
    sync();
    window.addEventListener(SHOPPING_EVENT, sync);
    return () => window.removeEventListener(SHOPPING_EVENT, sync);
  }, []);

  const update = (next) => {
    setList(next);
    writeList(next);
  };

  if (list === null) return null;

  const left = countItems(list);
  const total = list.reduce((n, r) => n + r.items.length, 0);

  return (
    <section className="section">
      <div className="container shopping">
        <SectionTitle eyebrow="SHOPPING LIST" title="רשימת הקניות" />
        {list.length === 0 ? (
          <div className="empty">
            <p>הרשימה ריקה. בדף של כל מנה יש כפתור &quot;לרשימת הקניות&quot;.</p>
            <Link href="/menu" className="btn">
              לתפריט
            </Link>
          </div>
        ) : (
          <>
            <div className="row no-print" style={{ justifyContent: 'center' }}>
              <a
                className="btn btn-primary"
                href={`https://wa.me/?text=${encodeURIComponent(`רשימת קניות מ-KRIMEAL\n\n${listAsText(list)}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                שליחה בוואטסאפ
              </a>
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(listAsText(list));
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } catch {
                    /* אין גישה ללוח */
                  }
                }}
              >
                {copied ? '✓ הועתק' : 'העתקה'}
              </button>
              <button type="button" className="btn" onClick={() => window.print()}>
                הדפסה
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => window.confirm('לרוקן את כל הרשימה?') && update([])}
              >
                ניקוי הרשימה
              </button>
            </div>
            {total ? (
              <p className="muted" style={{ textAlign: 'center' }}>
                {left ? `נשארו ${left} מתוך ${total} פריטים לקנות` : `סימנתם את כל ${total} הפריטים`}
              </p>
            ) : null}
            {list.map((r, ri) => (
              <div key={r.recipeId} className="panel shopping-recipe">
                <div className="shopping-head">
                  <Link href={`/menu/${r.recipeId}`}>
                    <h2>{r.title}</h2>
                  </Link>
                  {r.factor !== 1 ? <span className="muted">כמות ×{r.factor}</span> : null}
                  <button
                    type="button"
                    className="comment-delete no-print"
                    onClick={() => update(list.filter((_, n) => n !== ri))}
                  >
                    הסרה מהרשימה
                  </button>
                </div>
                {r.items.length === 0 ? <p className="muted">אין רכיבים במתכון הזה.</p> : null}
                <ul className="shopping-items">
                  {r.items.map((item, ii) => (
                    <li key={ii}>
                      <label className={item.done ? 'is-done' : ''}>
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() =>
                            update(
                              list.map((rr, n) =>
                                n !== ri
                                  ? rr
                                  : { ...rr, items: rr.items.map((it, m) => (m === ii ? { ...it, done: !it.done } : it)) },
                              ),
                            )
                          }
                        />
                        <span>{item.text}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  );
}
