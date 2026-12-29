'use client';

import { useCallback, useEffect, useState } from 'react';
import { imageSrc } from '@/lib/api';
import KashrutBadge from './KashrutBadge';

const EMPTY = { name: '', description: '', is_published: true, recipe_ids: [] };

// בניהול: תפריטים מיוחדים לאירועים ("תפריט לשבת", "לחג", "לאירוח")
export default function CollectionsPanel({ api, recipes }) {
  const [list, setList] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState('');
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api('/api/collections').then(setList), [api]);
  useEffect(() => {
    load().catch((err) => setNote({ type: 'error', text: err.message }));
  }, [load]);

  useEffect(() => {
    if (!note) return undefined;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const t = setTimeout(() => setNote(null), note.type === 'ok' ? 3500 : 7000);
    return () => clearTimeout(t);
  }, [note]);

  async function save(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setNote({ type: 'error', text: 'חסר למלא: שם התפריט' });
      return;
    }
    setBusy(true);
    try {
      const body = JSON.stringify(form);
      if (editingId) await api(`/api/collections/${editingId}`, { method: 'PUT', body });
      else await api('/api/collections', { method: 'POST', body });
      await load();
      setForm(EMPTY);
      setEditingId(null);
      setNote({ type: 'ok', text: 'התפריט נשמר' });
    } catch (err) {
      setNote({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function remove(c) {
    if (!window.confirm(`למחוק את "${c.name}"? המנות עצמן נשארות בתפריט.`)) return;
    try {
      await api(`/api/collections/${c.id}`, { method: 'DELETE' });
      await load();
      setNote({ type: 'ok', text: 'התפריט נמחק' });
    } catch (err) {
      setNote({ type: 'error', text: err.message });
    }
  }

  const byId = new Map(recipes.map((r) => [r.id, r]));
  const chosen = form.recipe_ids.map((id) => byId.get(id)).filter(Boolean);
  const options = recipes
    .filter((r) => !form.recipe_ids.includes(r.id))
    .filter((r) => !query.trim() || r.title.includes(query.trim()) || r.category.includes(query.trim()));

  return (
    <>
      {note ? <p className={`admin-message ${note.type === 'ok' ? 'ok' : 'alert'}`}>{note.text}</p> : null}
      <form className="panel" onSubmit={save} noValidate>
        <h2 style={{ fontSize: 24 }}>{editingId ? 'עריכת תפריט מיוחד' : 'תפריט מיוחד חדש'}</h2>
        <p className="muted hint">אוסף מנות לאירוע, למשל &quot;תפריט לשבת&quot;, &quot;לחנוכה&quot; או &quot;אירוח גדול&quot;. מופיע באתר תחת &quot;תפריטים מיוחדים&quot;.</p>
        <label className="field">
          שם התפריט
          <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} maxLength={80} placeholder="לדוגמה: תפריט לשבת" />
        </label>
        <label className="field">
          כמה מילים (לא חובה)
          <input
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            maxLength={300}
            placeholder="לדוגמה: כל מה שצריך לסעודת שבת, מהחלה ועד הקינוח"
          />
        </label>

        <fieldset className="pairing-picker">
          <legend>המנות בתפריט</legend>
          {chosen.length ? (
            <ul className="picked">
              {chosen.map((r, i) => (
                <li key={r.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageSrc(r.image_url)} alt="" />
                  <span>{r.title}</span>
                  <KashrutBadge value={r.kashrut} />
                  <span className="picked-actions">
                    <button
                      type="button"
                      className="mini-btn"
                      disabled={i === 0}
                      aria-label={`להקדים את ${r.title}`}
                      onClick={() =>
                        setForm((f) => {
                          const ids = [...f.recipe_ids];
                          [ids[i - 1], ids[i]] = [ids[i], ids[i - 1]];
                          return { ...f, recipe_ids: ids };
                        })
                      }
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      className="mini-btn"
                      aria-label={`להסיר את ${r.title}`}
                      onClick={() => setForm((f) => ({ ...f, recipe_ids: f.recipe_ids.filter((x) => x !== r.id) }))}
                    >
                      ✕
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted hint">עוד לא נבחרו מנות.</p>
          )}
          <input type="search" className="picker-search" placeholder="חיפוש מנה להוספה…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <ul className="picker-options">
            {options.slice(0, 40).map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setForm((f) => ({ ...f, recipe_ids: [...f.recipe_ids, r.id] }))}>
                  <span>+ {r.title}</span>
                  <span className="muted">{r.category}</span>
                  <KashrutBadge value={r.kashrut} />
                </button>
              </li>
            ))}
          </ul>
        </fieldset>

        <label className="check">
          <input type="checkbox" checked={form.is_published} onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))} />
          <span>מוצג לציבור</span>
        </label>
        <div className="row">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {editingId ? 'שמירת שינויים' : 'יצירת התפריט'}
          </button>
          {editingId ? (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY);
              }}
            >
              ביטול
            </button>
          ) : null}
        </div>
      </form>

      <div className="panel">
        <h2 style={{ fontSize: 22 }}>התפריטים המיוחדים ({list ? list.length : '…'})</h2>
        {list && list.length === 0 ? <p className="muted">עוד אין תפריטים מיוחדים.</p> : null}
        <ul className="admin-list">
          {(list || []).map((c) => (
            <li key={c.id}>
              <div className="row" style={{ gap: 12 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageSrc(c.image_url)} alt="" className="thumb" />
                <span>
                  <strong>{c.name}</strong>
                  <span className="muted"> · {c.recipe_count} מנות</span>
                  {!c.is_published ? <span className="draft-badge">לא מוצג</span> : null}
                </span>
              </div>
              <div className="row">
                <a href={`/collections/${c.id}`} className="btn btn-sm" target="_blank" rel="noreferrer">
                  צפייה
                </a>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setEditingId(c.id);
                    setForm({ name: c.name, description: c.description, is_published: c.is_published, recipe_ids: c.recipe_ids || [] });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  עריכה
                </button>
                <button type="button" className="btn btn-sm" onClick={() => remove(c)}>
                  מחיקה
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
