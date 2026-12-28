'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '@/lib/api';
import { useAuth } from './AuthProvider';
import { Stars } from './StarRating';

const when = (iso) =>
  new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));

function CommentForm({ placeholder, submitLabel, onSubmit, onCancel, autoFocus }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      className="comment-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setBusy(true);
        setError('');
        try {
          await onSubmit(text.trim());
          setText('');
        } catch (err) {
          setError(err.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        maxLength={1000}
        rows={3}
        required
        autoFocus={autoFocus}
        aria-label={placeholder}
      />
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      <div className="row">
        <button type="submit" className="btn btn-sm btn-primary" disabled={busy || !text.trim()}>
          {busy ? 'שולח…' : submitLabel}
        </button>
        {onCancel ? (
          <button type="button" className="btn btn-sm" onClick={onCancel}>
            ביטול
          </button>
        ) : null}
      </div>
    </form>
  );
}

function CommentBody({ c, canDelete, onDelete }) {
  return (
    <>
      <div className="comment-head">
        <span className="comment-author">{c.author}</span>
        {c.is_chef ? <span className="chef-badge">השפים · בעלי המסעדה</span> : null}
        {c.stars ? (
          <span className="comment-stars" title={`דירג/ה ${c.stars} כוכבים`}>
            <Stars value={c.stars} size={13} />
          </span>
        ) : null}
        <span className="comment-date">{when(c.created_at)}</span>
        {canDelete ? (
          <button type="button" className="comment-delete" onClick={onDelete}>
            מחיקה
          </button>
        ) : null}
      </div>
      <p className="comment-text">{c.body}</p>
    </>
  );
}

// תגובות האורחים על מנה, ותשובות של מטי ומוטי
export default function Comments({ recipeId }) {
  const { user, token, isAdmin } = useAuth();
  const pathname = usePathname();
  const [comments, setComments] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/api/recipes/${recipeId}/comments`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`API ${res.status}`))))
      .then(setComments)
      .catch((err) => {
        console.error('[KRIMEAL] טעינת התגובות נכשלה', err);
        setComments([]);
      });
  }, [recipeId]);

  const send = useCallback(
    async (body, parentId = null) => {
      const res = await fetch(`${API_URL}/api/recipes/${recipeId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(parentId ? { body, parent_id: parentId } : { body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        console.error(`[KRIMEAL] POST comments → ${res.status}`, data);
        throw new Error(data.error || 'השליחה נכשלה');
      }
      setComments((list) =>
        parentId
          ? list.map((c) => (c.id === parentId ? { ...c, replies: [...c.replies, data] } : c))
          : [data, ...list],
      );
      setReplyTo(null);
    },
    [recipeId, token],
  );

  async function remove(id, parentId) {
    if (!window.confirm('למחוק את התגובה?')) return;
    setError('');
    const res = await fetch(`${API_URL}/api/comments/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      console.error(`[KRIMEAL] DELETE comment → ${res.status}`);
      setError('המחיקה נכשלה');
      return;
    }
    setComments((list) =>
      parentId
        ? list.map((c) => (c.id === parentId ? { ...c, replies: c.replies.filter((r) => r.id !== id) } : c))
        : list.filter((c) => c.id !== id),
    );
  }

  const canDelete = (c) => isAdmin || (user?.id && c.user_id === user.id);
  const count = comments ? comments.reduce((n, c) => n + 1 + c.replies.length, 0) : 0;

  return (
    <section className="comments" aria-labelledby="comments-title">
      <h2 id="comments-title">
        תגובות האורחים{count ? <span className="muted"> ({count})</span> : null}
      </h2>

      {user ? (
        <CommentForm
          placeholder={isAdmin ? 'כתבו לאורחים (יופיע עם התגית "השפים · בעלי המסעדה")' : 'איך יצא לכם? מה אהבתם?'}
          submitLabel="שליחת תגובה"
          onSubmit={(b) => send(b)}
        />
      ) : (
        <p className="comments-guest">
          <Link href={`/login?next=${encodeURIComponent(pathname || '/')}`}>התחברו</Link> כדי להגיב על המנה.
        </p>
      )}

      {error ? <p className="alert">{error}</p> : null}

      {comments === null ? (
        <p className="muted">טוען תגובות…</p>
      ) : comments.length === 0 ? (
        <p className="muted">עוד אין תגובות. היו הראשונים!</p>
      ) : (
        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.id} className={c.is_chef ? 'comment by-chef' : 'comment'}>
              <CommentBody c={c} canDelete={canDelete(c)} onDelete={() => remove(c.id)} />

              {c.replies.length ? (
                <ul className="reply-list">
                  {c.replies.map((r) => (
                    <li key={r.id} className="comment reply">
                      <CommentBody c={r} canDelete={canDelete(r)} onDelete={() => remove(r.id, c.id)} />
                    </li>
                  ))}
                </ul>
              ) : null}

              {isAdmin ? (
                replyTo === c.id ? (
                  <CommentForm
                    placeholder={`תשובה ל${c.author}`}
                    submitLabel="שליחת תשובה"
                    onSubmit={(b) => send(b, c.id)}
                    onCancel={() => setReplyTo(null)}
                    autoFocus
                  />
                ) : (
                  <button type="button" className="comment-reply-btn" onClick={() => setReplyTo(c.id)}>
                    תשובה של השף
                  </button>
                )
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
