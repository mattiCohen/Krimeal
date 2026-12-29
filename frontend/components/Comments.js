'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { API_URL } from '@/lib/api';
import { useAuth } from './AuthProvider';
import { Stars } from './StarRating';
import RichText from './RichText';
import RichEditor from './RichEditor';
import { plainText } from '@/lib/richtext';

// אימוג'י לתגובה מהירה על תגובה
const REACTIONS = ['👍', '❤️', '😋', '😂', '👏', '🙏', '🔥', '😮'];

const when = (iso) =>
  new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));

function CommentForm({ placeholder, submitLabel, onSubmit, onCancel, autoFocus, initial = '' }) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const editor = useRef(null);
  const hasText = plainText(text).trim().length > 0;

  return (
    <form
      className="comment-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!hasText) return;
        if (text.length > 1000) {
          setError('התגובה ארוכה מדי');
          return;
        }
        setBusy(true);
        setError('');
        try {
          await onSubmit(text);
          editor.current?.clear();
          setText('');
        } catch (err) {
          setError(err.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <RichEditor ref={editor} initial={initial} placeholder={placeholder} autoFocus={autoFocus} onChange={setText} />
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      <div className="row">
        <button type="submit" className="btn btn-sm btn-primary" disabled={busy || !hasText}>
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

function Reactions({ c, canReact, onReact }) {
  const [open, setOpen] = useState(false);
  const list = c.reactions || [];
  if (!list.length && !canReact) return null;
  return (
    <div className="reactions">
      {list.map((r) => (
        <button
          key={r.emoji}
          type="button"
          className={r.mine ? 'reaction is-mine' : 'reaction'}
          disabled={!canReact}
          aria-pressed={r.mine}
          aria-label={`${r.emoji} ${r.count}`}
          onClick={() => onReact(r.emoji)}
        >
          {r.emoji} <span>{r.count}</span>
        </button>
      ))}
      {canReact ? (
        <span className="reaction-add">
          <button type="button" className="reaction" aria-label="תגובה באימוג'י" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            ☺ +
          </button>
          {open ? (
            <span className="emoji-pick">
              {REACTIONS.map((em) => (
                <button
                  key={em}
                  type="button"
                  aria-label={em}
                  onClick={() => {
                    onReact(em);
                    setOpen(false);
                  }}
                >
                  {em}
                </button>
              ))}
            </span>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}

function CommentBody({ c, canDelete, onDelete, canEdit, onEdit, canReact, onReact }) {
  const [editing, setEditing] = useState(false);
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
        {c.edited_at ? <span className="comment-date">(נערך)</span> : null}
        <span className="comment-actions">
          {canEdit && !editing ? (
            <button type="button" className="comment-delete" onClick={() => setEditing(true)}>
              עריכה
            </button>
          ) : null}
          {canDelete ? (
            <button type="button" className="comment-delete" onClick={onDelete}>
              מחיקה
            </button>
          ) : null}
        </span>
      </div>
      {editing ? (
        <CommentForm
          initial={c.body}
          placeholder="עריכת התגובה"
          submitLabel="שמירה"
          autoFocus
          onSubmit={async (body) => {
            await onEdit(body);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <p className="comment-text">
          <RichText text={c.body} />
        </p>
      )}
      <Reactions c={c} canReact={canReact} onReact={onReact} />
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
    fetch(`${API_URL}/api/recipes/${recipeId}/comments`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`API ${res.status}`))))
      .then(setComments)
      .catch((err) => {
        console.error('[KRIMEAL] טעינת התגובות נכשלה', err);
        setComments([]);
      });
  }, [recipeId, token]);

  // הגעה מקישור להתראה (#comment-12): גוללים לתגובה ומדגישים אותה רגע
  useEffect(() => {
    if (!comments || !window.location.hash.startsWith('#comment-')) return;
    const el = document.getElementById(window.location.hash.slice(1));
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('is-highlight');
    const t = setTimeout(() => el.classList.remove('is-highlight'), 2500);
    return () => clearTimeout(t);
  }, [comments]);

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

  // עדכון תגובה אחת ברשימה (גם אם היא תשובה בתוך תגובה)
  const patch = (id, parentId, changes) =>
    setComments((list) =>
      list.map((c) => {
        if (!parentId) return c.id === id ? { ...c, ...changes } : c;
        if (c.id !== parentId) return c;
        return { ...c, replies: c.replies.map((r) => (r.id === id ? { ...r, ...changes } : r)) };
      }),
    );

  async function edit(id, parentId, body) {
    const res = await fetch(`${API_URL}/api/comments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ body }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'השמירה נכשלה');
    patch(id, parentId, data);
  }

  async function react(id, parentId, emoji) {
    const res = await fetch(`${API_URL}/api/comments/${id}/reactions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ emoji }),
    });
    if (!res.ok) {
      console.error(`[KRIMEAL] PUT reaction → ${res.status}`);
      return;
    }
    patch(id, parentId, { reactions: await res.json() });
  }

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
  const canEdit = (c) => Boolean(user?.id && c.user_id === user.id);
  const canReact = Boolean(user?.id);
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
            <li key={c.id} id={`comment-${c.id}`} className={c.is_chef ? 'comment by-chef' : 'comment'}>
              <CommentBody
                c={c}
                canDelete={canDelete(c)}
                onDelete={() => remove(c.id)}
                canEdit={canEdit(c)}
                onEdit={(body) => edit(c.id, null, body)}
                canReact={canReact}
                onReact={(emoji) => react(c.id, null, emoji)}
              />

              {c.replies.length ? (
                <ul className="reply-list">
                  {c.replies.map((r) => (
                    <li key={r.id} id={`comment-${r.id}`} className="comment reply">
                      <CommentBody
                        c={r}
                        canDelete={canDelete(r)}
                        onDelete={() => remove(r.id, c.id)}
                        canEdit={canEdit(r)}
                        onEdit={(body) => edit(r.id, c.id, body)}
                        canReact={canReact}
                        onReact={(emoji) => react(r.id, c.id, emoji)}
                      />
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
