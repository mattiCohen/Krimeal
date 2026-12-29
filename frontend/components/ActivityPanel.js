'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Stars } from './StarRating';

const when = (iso) =>
  new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  );

// בניהול: כל התגובות והדירוגים של האורחים, מכל המנות. החדשים מסומנים
export default function ActivityPanel({ api }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api('/api/activity')
      .then(async (list) => {
        if (cancelled) return;
        setItems(list);
        // מסמנים שראיתם, ומאפסים את המספר שליד כפתור הניהול
        await api('/api/activity/seen', { method: 'POST' });
        window.dispatchEvent(new Event('krimeal-activity-seen'));
      })
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [api]);

  const fresh = items ? items.filter((i) => i.is_new).length : 0;

  return (
    <div className="panel">
      <h2 style={{ fontSize: 24 }}>
        הודעות מהאורחים{fresh ? <span className="new-count">{fresh} חדשות</span> : null}
      </h2>
      <p className="muted hint">תגובות ודירוגים של אורחים בכל המנות. ההודעות החדשות מאז הביקור הקודם שלכם כאן מסומנות.</p>
      {error ? <p className="alert">{error}</p> : null}
      {items === null && !error ? <p className="muted">טוען…</p> : null}
      {items && items.length === 0 ? <p className="muted">עוד אין תגובות או דירוגים.</p> : null}
      {items && items.length ? (
        <ul className="activity-list">
          {items.map((i) => (
            <li key={`${i.kind}-${i.id}-${i.at}`} className={i.is_new ? 'is-new' : ''}>
              <div className="activity-head">
                {i.is_new ? <span className="new-dot">חדש</span> : null}
                <strong>{i.author}</strong>
                <span>
                  {i.kind === 'rating' ? 'דירג/ה את' : i.is_reply ? 'ענה/תה בתגובות של' : 'הגיב/ה על'}
                </span>
                <Link href={`/menu/${i.recipe_id}#comments-title`} target="_blank">
                  {i.recipe_title}
                </Link>
                <span className="activity-date">{when(i.at)}</span>
              </div>
              {i.kind === 'rating' ? <Stars value={i.stars} size={16} /> : <p className="activity-body">{i.body}</p>}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
