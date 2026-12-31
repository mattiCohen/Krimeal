'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { API_URL, imageSrc } from '@/lib/api';
import { uploadPhoto } from '@/lib/upload';
import { useAuth } from './AuthProvider';

// "הכנתי את זה!": אורחים מעלים תמונה של המנה שהכינו. מוצגת לכולם אחרי אישור של השפים
export default function UserPhotos({ recipeId }) {
  const { user, token, isAdmin } = useAuth();
  const pathname = usePathname();
  const [photos, setPhotos] = useState([]);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [picked, setPicked] = useState(null); // { file, url } – תמונה שנבחרה ועוד לא נשלחה

  const load = useCallback(() => {
    fetch(`${API_URL}/api/recipes/${recipeId}/photos`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((res) => (res.ok ? res.json() : []))
      .then(setPhotos)
      .catch((err) => console.error('[KRIMEAL] טעינת התמונות נכשלה', err));
  }, [recipeId, token]);

  useEffect(load, [load]);

  // אחרי בחירת קובץ רק מציגים אותו. שולחים רק כשלוחצים "שליחה"
  function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (picked) URL.revokeObjectURL(picked.url);
    setPicked({ file, url: URL.createObjectURL(file) });
    setNote('');
  }

  function cancelPick() {
    if (picked) URL.revokeObjectURL(picked.url);
    setPicked(null);
  }

  useEffect(() => () => picked && URL.revokeObjectURL(picked.url), [picked]);

  async function send() {
    if (!picked) return;
    setBusy(true);
    setNote('');
    try {
      const url = await uploadPhoto(picked.file, token);
      const res = await fetch(`${API_URL}/api/recipes/${recipeId}/photos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ image_url: url, caption }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'ההעלאה נכשלה');
      setCaption('');
      setPicked(null);
      setNote(data.approved ? 'התמונה עלתה!' : 'תודה! התמונה תופיע כאן אחרי שהשפים יאשרו אותה.');
      load();
    } catch (err) {
      console.error('[KRIMEAL] העלאת תמונה נכשלה', err);
      setNote(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    if (!window.confirm('למחוק את התמונה?')) return;
    const res = await fetch(`${API_URL}/api/photos/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setPhotos((list) => list.filter((p) => p.id !== id));
  }

  return (
    <section className="user-photos no-print" aria-labelledby="photos-title">
      <h2 id="photos-title">הכנתי את זה!</h2>
      <p className="muted pairings-sub">תמונות של אורחים שהכינו את המנה בבית</p>

      {photos.length ? (
        <ul className="photo-grid">
          {photos.map((p) => (
            <li key={p.id} className={p.approved ? '' : 'is-pending'}>
              <a href={imageSrc(p.image_url)} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageSrc(p.image_url)} alt={p.caption || `התמונה של ${p.author}`} loading="lazy" />
              </a>
              <span className="photo-meta">
                <strong>{p.author}</strong>
                {p.caption ? ` · ${p.caption}` : ''}
                {!p.approved ? <span className="draft-badge">מחכה לאישור</span> : null}
              </span>
              {user && (p.user_id === user.id || isAdmin) ? (
                <button type="button" className="comment-delete" onClick={() => remove(p.id)}>
                  מחיקה
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">עוד אין תמונות. הכנתם? העלו תמונה!</p>
      )}

      {user ? (
        <div className="photo-upload">
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="כמה מילים (לא חובה), למשל: יצא מושלם!"
            maxLength={200}
            className="picker-search"
          />
          {picked ? (
            <div className="photo-preview">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={picked.url} alt="התמונה שבחרתם" />
              <div className="row">
                <button type="button" className="btn btn-sm btn-primary" onClick={send} disabled={busy}>
                  {busy ? 'שולח…' : 'שליחה'}
                </button>
                <label className="btn btn-sm photo-replace">
                  בחירת תמונה אחרת
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} disabled={busy} hidden />
                </label>
                <button type="button" className="btn btn-sm" onClick={cancelPick} disabled={busy}>
                  ביטול
                </button>
              </div>
            </div>
          ) : (
            <div className="field">
              <span>העלאת תמונה של המנה שהכנתם</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} aria-label="בחירת תמונה" />
            </div>
          )}
          {note ? <p className="muted">{note}</p> : null}
        </div>
      ) : (
        <p className="comments-guest">
          <Link href={`/login?next=${encodeURIComponent(pathname || '/')}`}>התחברו</Link> כדי להעלות תמונה.
        </p>
      )}
    </section>
  );
}
