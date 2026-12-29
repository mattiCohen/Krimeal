'use client';

import RichText from '@/components/RichText';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import SectionTitle from '@/components/SectionTitle';

const when = (iso) =>
  new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

// האזור האישי: תשובות של השפים לתגובות שלכם
export default function NotificationsPage() {
  const { ready, token, user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const call = useCallback(
    (path, options = {}) =>
      fetch(`${API_URL}${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      }),
    [token],
  );

  useEffect(() => {
    if (!token) return;
    call('/api/notifications')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`API ${res.status}`))))
      .then(setItems)
      .catch((err) => {
        console.error('[KRIMEAL] טעינת ההתראות נכשלה', err);
        setError('לא הצלחנו לטעון את ההתראות. נסו לרענן');
      });
  }, [token, call]);

  async function markRead(ids, all = false) {
    setItems((list) => list.map((n) => (all || ids.includes(n.id) ? { ...n, is_read: true } : n)));
    await call('/api/notifications/read', { method: 'POST', body: JSON.stringify(all ? { all: true } : { ids }) }).catch(() => {});
    window.dispatchEvent(new Event('krimeal-notifications-changed'));
  }

  if (!ready) return null;
  const unread = (items || []).filter((n) => !n.is_read).length;

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <SectionTitle eyebrow="NOTIFICATIONS" title="התראות" subtitle="כאן תראו כשהשפים עונים לתגובות שלכם" />
        {!user ? (
          <div className="empty">
            <p>כדי לראות התראות צריך להתחבר.</p>
            <Link href="/login?next=/notifications" className="btn btn-primary">
              התחברות
            </Link>
          </div>
        ) : error ? (
          <p className="empty">{error}</p>
        ) : items === null ? (
          <p className="empty">טוען…</p>
        ) : items.length === 0 ? (
          <div className="empty">
            <p>עוד אין התראות. כשהשפים יענו לתגובה שלכם, תראו את זה כאן.</p>
            <Link href="/menu" className="btn">
              לתפריט
            </Link>
          </div>
        ) : (
          <>
            {unread ? (
              <div className="row" style={{ justifyContent: 'flex-start', marginBottom: 14 }}>
                <button type="button" className="btn btn-sm" onClick={() => markRead([], true)}>
                  סימון הכול כנקרא
                </button>
              </div>
            ) : null}
            <ul className="activity-list">
              {items.map((n) => (
                <li key={n.id} className={n.is_read ? '' : 'is-new'}>
                  <div className="activity-head">
                    {!n.is_read ? <span className="new-dot">חדש</span> : null}
                    <strong>{n.author}</strong>
                    {n.is_chef ? <span className="chef-badge">השפים · בעלי המסעדה</span> : null}
                    <span>ענו לתגובה שלכם על</span>
                    <Link
                      href={`/menu/${n.recipe_id}#comment-${n.parent_id}`}
                      onClick={() => !n.is_read && markRead([n.id])}
                    >
                      {n.recipe_title}
                    </Link>
                    <span className="activity-date">{when(n.created_at)}</span>
                  </div>
                  <p className="muted notif-quote">
                    התגובה שלכם: <RichText text={n.my_comment} />
                  </p>
                  <p className="activity-body">
                    <RichText text={n.body} />
                  </p>
                  {!n.is_read ? (
                    <button type="button" className="comment-reply-btn" onClick={() => markRead([n.id])}>
                      סימון כנקרא
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
