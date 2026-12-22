'use client';

import { useCallback, useEffect, useState } from 'react';
import { API_URL, imageSrc } from '@/lib/api';

const EMPTY = {
  title: '',
  category: 'מנות עיקריות',
  description: '',
  image_url: '',
  servings: '',
  prep_minutes: '',
  ingredients: '',
  steps: '',
  is_chef_selection: false,
};

const lines = (text) => text.split('\n').map((s) => s.trim()).filter(Boolean);

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [recipes, setRecipes] = useState([]);
  const [areas, setAreas] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const saved = sessionStorage.getItem('krimeal-admin-token');
    if (saved) setToken(saved);
  }, []);

  const api = useCallback(
    async (path, options = {}) => {
      const res = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });
      if (res.status === 401) {
        sessionStorage.removeItem('krimeal-admin-token');
        setToken('');
        throw new Error('סיסמת הניהול שגויה');
      }
      if (res.status === 204) return null;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'שגיאה');
      return data;
    },
    [token],
  );

  const load = useCallback(async () => {
    const [r, a] = await Promise.all([api('/api/recipes'), api('/api/areas')]);
    setRecipes(r);
    setAreas(a);
  }, [api]);

  useEffect(() => {
    if (token) load().catch((e) => setMessage({ type: 'error', text: e.message }));
  }, [token, load]);

  async function uploadImage(file) {
    const { mode, uploadUrl, publicUrl } = await api('/api/uploads/presign', {
      method: 'POST',
      body: JSON.stringify({ contentType: file.type }),
    });
    // במצב local התמונה נשמרת בשרת שלנו, ולכן צריך גם את סיסמת הניהול
    const put =
      mode === 'local'
        ? await fetch(`${API_URL}${uploadUrl}`, {
            method: 'PUT',
            headers: { 'Content-Type': file.type, Authorization: `Bearer ${token}` },
            body: file,
          })
        : await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
    if (!put.ok) throw new Error('העלאת התמונה נכשלה');
    return publicUrl;
  }

  async function onRecipeImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage(null);
    try {
      const url = await uploadImage(file);
      setForm((f) => ({ ...f, image_url: url }));
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function onAreaImage(slug, file) {
    if (!file) return;
    setBusy(true);
    setMessage(null);
    try {
      const url = await uploadImage(file);
      await api(`/api/areas/${slug}`, { method: 'PUT', body: JSON.stringify({ image_url: url }) });
      await load();
      setMessage({ type: 'ok', text: 'התמונה עודכנה' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function startEdit(id) {
    setMessage(null);
    try {
      const r = await api(`/api/recipes/${id}`);
      setEditingId(id);
      setForm({
        title: r.title,
        category: r.category,
        description: r.description,
        image_url: r.image_url,
        servings: r.servings ?? '',
        prep_minutes: r.prep_minutes ?? '',
        ingredients: r.ingredients.join('\n'),
        steps: r.steps.join('\n'),
        is_chef_selection: r.is_chef_selection,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const payload = { ...form, ingredients: lines(form.ingredients), steps: lines(form.steps) };
    try {
      if (editingId) {
        await api(`/api/recipes/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await api('/api/recipes', { method: 'POST', body: JSON.stringify(payload) });
      }
      setForm(EMPTY);
      setEditingId(null);
      await load();
      setMessage({ type: 'ok', text: 'המנה נשמרה בתפריט' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(id, title) {
    if (!window.confirm(`למחוק את "${title}" מהתפריט?`)) return;
    try {
      await api(`/api/recipes/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  if (!token) {
    return (
      <div className="admin">
        <form
          className="panel"
          style={{ maxWidth: 420, margin: '0 auto', width: '100%' }}
          onSubmit={(e) => {
            e.preventDefault();
            sessionStorage.setItem('krimeal-admin-token', tokenInput);
            setToken(tokenInput);
          }}
        >
          <h1 style={{ fontSize: 28 }}>כניסה לניהול</h1>
          <label className="field">
            סיסמת ניהול
            <input type="password" value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} required />
          </label>
          {message ? <p className="alert">{message.text}</p> : null}
          <button type="submit" className="btn btn-primary">
            כניסה
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="admin">
      <h1 style={{ fontSize: 32 }}>ניהול המסעדה</h1>
      {message ? <p className={message.type === 'ok' ? 'ok' : 'alert'}>{message.text}</p> : null}

      <form className="panel" onSubmit={onSubmit}>
        <h2 style={{ fontSize: 24 }}>{editingId ? 'עריכת מנה' : 'מנה חדשה בתפריט'}</h2>
        <div className="form-grid">
          <label className="field">
            שם המנה
            <input value={form.title} onChange={set('title')} required />
          </label>
          <label className="field">
            קטגוריה
            <input value={form.category} onChange={set('category')} list="categories" />
            <datalist id="categories">
              {[...new Set(recipes.map((r) => r.category))].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>
          <label className="field">
            מספר מנות
            <input type="number" min="1" value={form.servings} onChange={set('servings')} />
          </label>
          <label className="field">
            זמן הכנה (דקות)
            <input type="number" min="0" value={form.prep_minutes} onChange={set('prep_minutes')} />
          </label>
        </div>
        <label className="field">
          תיאור קצר
          <input value={form.description} onChange={set('description')} />
        </label>
        <div className="form-grid">
          <label className="field">
            רכיבים (רכיב בכל שורה)
            <textarea value={form.ingredients} onChange={set('ingredients')} />
          </label>
          <label className="field">
            אופן ההכנה (שלב בכל שורה)
            <textarea value={form.steps} onChange={set('steps')} />
          </label>
        </div>
        <div className="row">
          <label className="field" style={{ flex: '1 1 260px' }}>
            תמונה (חובה)
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onRecipeImage} disabled={busy} />
          </label>
          {form.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageSrc(form.image_url)} alt="" className="thumb" style={{ width: 96, height: 96 }} />
          ) : null}
        </div>
        <label className="check">
          <input type="checkbox" checked={form.is_chef_selection} onChange={set('is_chef_selection')} />
          <span className="latin">Chef&apos;s Selection</span>
        </label>
        <div className="row">
          <button type="submit" className="btn btn-primary" disabled={busy || !form.image_url}>
            {editingId ? 'שמירת שינויים' : 'הוספה לתפריט'}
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

      <section className="panel" aria-labelledby="list-title">
        <h2 id="list-title" style={{ fontSize: 24 }}>
          המנות בתפריט ({recipes.length})
        </h2>
        <ul className="admin-list">
          {recipes.map((r) => (
            <li key={r.id}>
              <div className="row">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageSrc(r.image_url)} alt="" className="thumb" />
                <span>
                  {r.title} <span className="muted">· {r.category}</span>
                </span>
              </div>
              <div className="row">
                <button type="button" className="btn" onClick={() => startEdit(r.id)}>
                  עריכה
                </button>
                <button type="button" className="btn btn-danger" onClick={() => onDelete(r.id, r.title)}>
                  מחיקה
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel" aria-labelledby="areas-title">
        <h2 id="areas-title" style={{ fontSize: 24 }}>
          תמונות של מקומות הישיבה
        </h2>
        <ul className="admin-list">
          {areas.map((a) => (
            <li key={a.slug}>
              <div className="row">
                {a.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageSrc(a.image_url)} alt="" className="thumb" />
                ) : (
                  <div className="thumb" />
                )}
                <span className="latin">{a.name_en}</span>
              </div>
              <label className="field">
                <span className="sr-only">תמונה עבור {a.name_he}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={busy}
                  onChange={(e) => onAreaImage(a.slug, e.target.files?.[0])}
                />
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
