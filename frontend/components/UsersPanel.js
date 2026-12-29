'use client';

import RichText from './RichText';
import Link from 'next/link';
import { Fragment, useEffect, useState } from 'react';
import { Stars } from './StarRating';
import { ChatIcon, HeartIcon } from './Icons';

// תאריך ושעה, כדי שיהיה ברור גם הסדר של פעולות מאותו יום
const date = (iso) =>
  iso
    ? new Intl.DateTimeFormat('he-IL', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Jerusalem',
      }).format(new Date(iso))
    : '—';

// בניהול: כל המשתמשים הרשומים. לחיצה על משתמש פותחת את הדירוגים והתגובות שלו
export default function UsersPanel({ api }) {
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);
  const [details, setDetails] = useState({});
  const [query, setQuery] = useState('');

  useEffect(() => {
    api('/api/users')
      .then(setUsers)
      .catch((err) => setError(err.message));
  }, [api]);

  async function toggle(id) {
    if (open === id) {
      setOpen(null);
      return;
    }
    setOpen(id);
    if (!details[id]) {
      try {
        const d = await api(`/api/users/${id}`);
        setDetails((prev) => ({ ...prev, [id]: d }));
      } catch (err) {
        setError(err.message);
      }
    }
  }

  const q = query.trim().toLowerCase();
  const shown = (users || []).filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.includes(q));

  return (
    <div className="panel">
      <h2 style={{ fontSize: 24 }}>
        משתמשים רשומים{users ? <span className="muted"> ({users.length})</span> : null}
      </h2>
      <input
        type="search"
        className="picker-search"
        placeholder="חיפוש לפי שם או אימייל…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {error ? <p className="alert">{error}</p> : null}
      {users === null && !error ? <p className="muted">טוען…</p> : null}
      {users && shown.length === 0 ? <p className="muted">לא נמצאו משתמשים.</p> : null}

      <ul className="user-list">
        {shown.map((u) => {
          const d = details[u.id];
          return (
            <li key={u.id} className="user-row">
              <button type="button" className="user-summary" aria-expanded={open === u.id} onClick={() => toggle(u.id)}>
                <span>
                  <strong>{u.name}</strong>
                  {u.role === 'admin' ? <span className="chef-badge" style={{ marginInlineStart: 8 }}>השפים</span> : null}
                </span>
                <span className="user-email">{u.email}</span>
                <span className="user-stat">★ {u.ratings_count} דירוגים</span>
                <span className="user-stat user-stat-extra"><ChatIcon size={15} /> {u.comments_count} תגובות</span>
                <span className="user-stat user-stat-extra"><HeartIcon size={15} /> {u.favorites_count}</span>
                <span aria-hidden="true">{open === u.id ? '▲' : '▼'}</span>
              </button>

              {open === u.id ? (
                <div className="user-detail">
                  <p className="muted hint" style={{ gridColumn: '1 / -1', margin: 0 }}>
                    נרשם/ה ב-{date(u.created_at)} {u.with_google ? '(עם גוגל)' : ''} · פעיל/ה באתר לאחרונה: {date(u.last_active_at)}
                  </p>
                  {!d ? (
                    <p className="muted">טוען…</p>
                  ) : (
                    <>
                      <div>
                        <h4>דירוגים ({d.ratings.length})</h4>
                        {d.ratings.length ? (
                          <ul>
                            {d.ratings.map((r) => (
                              <li key={r.recipe_id}>
                                <Link href={`/menu/${r.recipe_id}`} target="_blank">
                                  {r.recipe_title}
                                </Link>
                                <Stars value={r.stars} size={13} />
                                <span className="muted">{date(r.at)}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="muted">אין דירוגים</p>
                        )}
                      </div>
                      <div>
                        <h4>תגובות ({d.comments.length})</h4>
                        {d.comments.length ? (
                          <ul>
                            {d.comments.map((c) => (
                              <Fragment key={c.id}>
                                <li>
                                  <Link href={`/menu/${c.recipe_id}#comments-title`} target="_blank">
                                    {c.recipe_title}
                                  </Link>
                                  <span className="muted">
                                    {c.is_reply ? 'תשובה · ' : ''}
                                    {date(c.at)}
                                  </span>
                                </li>
                                <li className="activity-body" style={{ marginBottom: 6 }}>
                                  <RichText text={c.body} />
                                </li>
                              </Fragment>
                            ))}
                          </ul>
                        ) : (
                          <p className="muted">אין תגובות</p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
