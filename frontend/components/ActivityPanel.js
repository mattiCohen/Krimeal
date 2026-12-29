'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { imageSrc } from '@/lib/api';
import { Stars } from './StarRating';
import RichText from './RichText';

const when = (iso) =>
  new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  );

const changed = () => window.dispatchEvent(new Event('krimeal-activity-changed'));

// בניהול: כל התגובות, הדירוגים והתמונות של האורחים. מסומן מה קראתם ועל מה עניתם
export default function ActivityPanel({ api }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [onlyUnread, setOnlyUnread] = useState(false);

  const load = useCallback(
    () =>
      api('/api/activity')
        .then(setItems)
        .catch((err) => setError(err.message)),
    [api],
  );
  useEffect(() => {
    load();
  }, [load]);

  async function mark(keys, isRead) {
    setItems((list) => list.map((i) => (keys.includes(i.item_key) ? { ...i, is_read: isRead } : i)));
    try {
      await api('/api/activity/read', { method: 'POST', body: JSON.stringify({ keys, is_read: isRead }) });
      changed();
    } catch (err) {
      setError(err.message);
      load();
    }
  }

  async function markAll() {
    try {
      await api('/api/activity/seen', { method: 'POST' });
      setItems((list) => list.map((i) => ({ ...i, is_read: true })));
      changed();
    } catch (err) {
      setError(err.message);
    }
  }

  async function approve(item, approved) {
    try {
      await api(`/api/photos/${item.id}/approve`, { method: 'PUT', body: JSON.stringify({ approved }) });
      setItems((list) => list.map((i) => (i.item_key === item.item_key ? { ...i, approved, is_read: true } : i)));
      mark([item.item_key], true);
    } catch (err) {
      setError(err.message);
    }
  }

  async function removePhoto(item) {
    if (!window.confirm('למחוק את התמונה?')) return;
    try {
      await api(`/api/photos/${item.id}`, { method: 'DELETE' });
      setItems((list) => list.filter((i) => i.item_key !== item.item_key));
      changed();
    } catch (err) {
      setError(err.message);
    }
  }

  const unread = items ? items.filter((i) => !i.is_read).length : 0;
  const shown = (items || []).filter((i) => !onlyUnread || !i.is_read);

  return (
    <div className="panel">
      <h2 style={{ fontSize: 24 }}>
        הודעות מהאורחים{unread ? <span className="new-count">{unread} לא נקראו</span> : null}
      </h2>
      <p className="muted hint">
        תגובות, דירוגים ותמונות של אורחים בכל המנות. כשנכנסים לקישור של מנה, ההודעה מסומנת כנקראה. אפשר גם לסמן ידנית.
      </p>
      <div className="row">
        <label className="check">
          <input type="checkbox" checked={onlyUnread} onChange={(e) => setOnlyUnread(e.target.checked)} />
          <span>רק מה שלא נקרא</span>
        </label>
        {unread ? (
          <button type="button" className="btn btn-sm" onClick={markAll}>
            סימון הכול כנקרא
          </button>
        ) : null}
      </div>
      {error ? <p className="alert">{error}</p> : null}
      {items === null && !error ? <p className="muted">טוען…</p> : null}
      {items && shown.length === 0 ? <p className="muted">{onlyUnread ? 'קראתם הכול ✓' : 'עוד אין הודעות.'}</p> : null}

      {shown.length ? (
        <ul className="activity-list">
          {shown.map((i) => (
            <li key={i.item_key} className={i.is_read ? '' : 'is-new'}>
              <div className="activity-head">
                {!i.is_read ? <span className="new-dot">לא נקרא</span> : null}
                <strong>{i.author}</strong>
                <span>
                  {i.kind === 'rating'
                    ? 'דירג/ה את'
                    : i.kind === 'photo'
                      ? 'העלה/תה תמונה של'
                      : i.is_reply
                        ? 'ענה/תה בתגובות של'
                        : 'הגיב/ה על'}
                </span>
                <Link
                  href={`/menu/${i.recipe_id}${i.kind === 'photo' ? '#photos-title' : '#comments-title'}`}
                  target="_blank"
                  onClick={() => !i.is_read && mark([i.item_key], true)}
                >
                  {i.recipe_title}
                </Link>
                {i.kind === 'comment' && !i.is_reply ? (
                  i.replied ? (
                    <span className="replied-badge">✓ עניתם</span>
                  ) : (
                    <span className="not-replied">עוד לא עניתם</span>
                  )
                ) : null}
                {i.kind === 'photo' ? (
                  <span className={i.approved ? 'replied-badge' : 'not-replied'}>{i.approved ? '✓ מוצגת באתר' : 'מחכה לאישור'}</span>
                ) : null}
                <span className="activity-date">{when(i.at)}</span>
              </div>

              {i.kind === 'rating' ? <Stars value={i.stars} size={16} /> : null}
              {i.kind === 'comment' ? (
                <p className="activity-body">
                  <RichText text={i.body} />
                </p>
              ) : null}
              {i.kind === 'photo' ? (
                <div className="row" style={{ alignItems: 'flex-start' }}>
                  <a href={imageSrc(i.image_url)} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageSrc(i.image_url)} alt="" className="thumb" style={{ width: 120, height: 120 }} />
                  </a>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {i.body ? <span>{i.body}</span> : null}
                    <div className="row">
                      {i.approved ? (
                        <button type="button" className="btn btn-sm" onClick={() => approve(i, false)}>
                          הסתרה מהאתר
                        </button>
                      ) : (
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => approve(i, true)}>
                          אישור והצגה באתר
                        </button>
                      )}
                      <button type="button" className="btn btn-sm" onClick={() => removePhoto(i)}>
                        מחיקה
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              <button type="button" className="comment-reply-btn" onClick={() => mark([i.item_key], !i.is_read)}>
                {i.is_read ? 'סימון כלא נקרא' : 'סימון כנקרא'}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
