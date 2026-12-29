'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { API_URL, imageSrc } from '@/lib/api';
import { enhancePhoto, shrinkPhoto } from '@/lib/enhance';
import { useAuth } from '@/components/AuthProvider';
import PairingPicker from '@/components/PairingPicker';
import ActivityPanel from '@/components/ActivityPanel';
import UsersPanel from '@/components/UsersPanel';
import SettingsPanel from '@/components/SettingsPanel';
import Select from '@/components/Select';
import CollectionsPanel from '@/components/CollectionsPanel';

const EMPTY = {
  title: '',
  category: 'עיקריות',
  area_slug: '',
  kashrut: '',
  description: '',
  image_url: '',
  yield_text: '',
  prep_text: '',
  ingredients: '',
  steps: '',
  is_chef_selection: false,
  // מנה חדשה בלי תמונה לא מוצגת לציבור. כשמוסיפים תמונה – מוצגת (אלא אם שיניתם ידנית)
  is_published: false,
  pairing_ids: [],
};

const lines = (text) => text.split('\n').map((s) => s.trim()).filter(Boolean);
const TABS = [
  { id: 'recipes', label: 'מנות' },
  { id: 'categories', label: 'קטגוריות בתפריט' },
  { id: 'areas', label: 'מקומות ישיבה' },
  { id: 'collections', label: 'תפריטים מיוחדים' },
  { id: 'activity', label: 'הודעות' },
  { id: 'users', label: 'משתמשים' },
  { id: 'settings', label: 'הגדרות' },
];

export default function AdminPage() {
  const { ready, token, user, isAdmin, logout } = useAuth();
  const [tab, setTab] = useState('recipes');
  const [recipes, setRecipes] = useState([]);
  const [areas, setAreas] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const messageRef = useRef(null);
  const [enhance, setEnhance] = useState(true);
  // האם שיניתם ידנית את "מוצג לציבור" (ואז התמונה כבר לא משנה אותו)
  const [publishTouched, setPublishTouched] = useState(false);

  // כניסה מהמספר שליד "ניהול" פותחת ישר את ההודעות
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('tab');
    if (wanted && TABS.some((t) => t.id === wanted)) setTab(wanted);
  }, []);

  // כל הודעה מופיעה בראש הדף: גוללים למעלה, וההודעה נעלמת לבד אחרי כמה שניות
  useEffect(() => {
    if (!message) return undefined;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const t = setTimeout(() => setMessage(null), message.type === 'ok' ? 3500 : 7000);
    return () => clearTimeout(t);
  }, [message]);

  // ההעדפה של שיפור התמונות נשמרת בדפדפן
  useEffect(() => {
    try {
      if (localStorage.getItem('krimeal-enhance') === 'off') setEnhance(false);
    } catch {
      /* אין גישה לאחסון */
    }
  }, []);
  function toggleEnhance(on) {
    setEnhance(on);
    try {
      localStorage.setItem('krimeal-enhance', on ? 'on' : 'off');
    } catch {
      /* אין גישה לאחסון */
    }
  }
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');

  const api = useCallback(
    async (path, options = {}) => {
      const method = options.method || 'GET';
      let res;
      try {
        res = await fetch(`${API_URL}${path}`, {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            ...(options.headers || {}),
          },
        });
      } catch (err) {
        console.error(`[KRIMEAL] ${method} ${API_URL}${path}: אין חיבור לשרת`, err);
        throw new Error('אין חיבור לשרת. נסו שוב בעוד רגע');
      }
      if (!res.ok && res.status !== 204) {
        console.error(`[KRIMEAL] ${method} ${path} → ${res.status} ${res.statusText}`);
      }
      if (res.status === 401) {
        logout();
        throw new Error('ההתחברות פגה. התחברו שוב');
      }
      if (res.status === 403) throw new Error('אין לחשבון הזה הרשאת ניהול');
      if (res.status === 204) return null;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'שגיאה');
      return data;
    },
    [token, logout],
  );

  const load = useCallback(async () => {
    const [r, a, c] = await Promise.all([api('/api/recipes'), api('/api/areas'), api('/api/categories')]);
    setRecipes(r);
    setAreas(a);
    setCategories(c);
  }, [api]);

  useEffect(() => {
    if (isAdmin)
      load().catch((e) => {
        console.error('[KRIMEAL]', e);
        setMessage({ type: 'error', text: e.message });
      });
  }, [isAdmin, load]);

  // הרצת פעולה עם הודעת הצלחה או שגיאה
  async function run(action, okText) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      if (okText) setMessage({ type: 'ok', text: okText });
      return true;
    } catch (err) {
      console.error('[KRIMEAL]', err);
      setMessage({ type: 'error', text: err.message });
      return false;
    } finally {
      setBusy(false);
    }
  }

  // kind: 'food' למנות (גוונים חמים יותר), 'room' למקומות הישיבה
  async function uploadImage(original, kind = 'food') {
    let file = original;
    try {
      file = enhance ? await enhancePhoto(original, { warm: kind === 'food' }) : await shrinkPhoto(original);
    } catch (err) {
      console.error('[KRIMEAL] עיבוד התמונה נכשל, מעלים את המקור', err);
    }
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
    // בענן השרת מחזיר את הכתובת הסופית של התמונה
    try {
      const saved = await put.json();
      if (saved && saved.publicUrl) return saved.publicUrl;
    } catch {
      /* תשובה בלי גוף: משתמשים בכתובת המקורית */
    }
    return publicUrl;
  }

  // ---------- מנות ----------
  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  function onRecipeImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    run(async () => {
      const url = await uploadImage(file);
      setForm((f) => ({ ...f, image_url: url, is_published: publishTouched ? f.is_published : true }));
    });
  }

  async function startEdit(id) {
    await run(async () => {
      const r = await api(`/api/recipes/${id}`);
      setEditingId(id);
      setPublishTouched(true);
      setForm({
        title: r.title,
        category: r.category,
        area_slug: r.area_slug || '',
        kashrut: r.kashrut || '',
        description: r.description,
        image_url: r.image_url,
        yield_text: r.yield_text || '',
        prep_text: r.prep_text || (r.prep_minutes ? `${r.prep_minutes} דקות` : ''),
        ingredients: r.ingredients.join('\n'),
        steps: r.steps.join('\n'),
        is_chef_selection: r.is_chef_selection,
        is_published: r.is_published !== false,
        pairing_ids: r.pairing_ids || [],
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  async function onSubmit(e) {
    e.preventDefault();
    // שדות חובה: מציגים הודעה ברורה מה חסר
    const missing = [];
    if (!form.title.trim()) missing.push('שם המנה');
    if (!form.category.trim()) missing.push('קטגוריה');
    if (!form.kashrut) missing.push('בשרי / חלבי / פרווה');
    if (missing.length) {
      setMessage({ type: 'error', text: `חסר למלא: ${missing.join(', ')}` });
      return;
    }
    const payload = { ...form, ingredients: lines(form.ingredients), steps: lines(form.steps) };
    const ok = await run(async () => {
      if (editingId) {
        await api(`/api/recipes/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await api('/api/recipes', { method: 'POST', body: JSON.stringify(payload) });
      }
      await load();
    }, 'המנה נשמרה בתפריט');
    if (ok) {
      setForm(EMPTY);
      setEditingId(null);
      setPublishTouched(false);
    }
  }

  function onDelete(id, title) {
    if (!window.confirm(`למחוק את "${title}" מהתפריט?`)) return;
    run(async () => {
      await api(`/api/recipes/${id}`, { method: 'DELETE' });
      await load();
    }, 'המנה נמחקה');
  }

  if (!ready) return null;

  if (!user || !isAdmin) {
    return (
      <div className="admin">
        <div className="panel" style={{ maxWidth: 440, margin: '0 auto', width: '100%', textAlign: 'center' }}>
          <h1 style={{ fontSize: 28 }}>ניהול המסעדה</h1>
          {user ? (
            <p>החשבון {user.email} לא מוגדר כשף של המסעדה.</p>
          ) : (
            <>
              <p>הכניסה לניהול מיועדת למטי ולמוטי בלבד.</p>
              <a href="/login?next=/admin" className="btn btn-primary">
                התחברות
              </a>
            </>
          )}
        </div>
      </div>
    );
  }

  const areaName = (slug) => areas.find((a) => a.slug === slug)?.name_he;

  return (
    <div className="admin">
      <div className="admin-head">
        <h1 style={{ fontSize: 32 }}>ניהול המסעדה</h1>
        <div className="row">
          <a href="/" className="btn">
            לאתר
          </a>
          <button
            type="button"
            className="btn"
            onClick={logout}
          >
            יציאה
          </button>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="אזורי ניהול">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`tab${tab === t.id ? ' is-active' : ''}`}
            onClick={() => {
              setTab(t.id);
              setMessage(null);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {message ? (
        <p ref={messageRef} className={`admin-message ${message.type === 'ok' ? 'ok' : 'alert'}`} role="status">
          {message.text}
        </p>
      ) : null}

      {tab === 'recipes' ? (
        <>
          <form className="panel" onSubmit={onSubmit} noValidate>
            <h2 style={{ fontSize: 24 }}>{editingId ? 'עריכת מנה' : 'מנה חדשה בתפריט'}</h2>
            <div className="form-grid">
              <label className="field">
                שם המנה
                <input value={form.title} onChange={set('title')} placeholder="לדוגמה: לחם הבית" required />
              </label>
              <div className="field">
                <span>קטגוריה בתפריט</span>
                <Select
                  label="קטגוריה בתפריט"
                  value={form.category}
                  onChange={(v) => setForm((f) => ({ ...f, category: v }))}
                  options={[
                    ...(!categories.some((c) => c.name === form.category) ? [{ value: form.category, label: form.category }] : []),
                    ...categories.map((c) => ({ value: c.name, label: c.name })),
                  ]}
                />
              </div>
              <div className="field">
                <span>באיזה חדר מגישים</span>
                <Select
                  label="באיזה חדר מגישים"
                  value={form.area_slug}
                  options={[
                    { value: '', label: 'בלי חדר מסוים' },
                    ...areas.map((a) => ({
                      value: a.slug,
                      label: `${a.name_he}${a.kashrut ? ` (${a.kashrut === 'meat' ? 'בשרי' : 'חלבי'})` : ''}`,
                    })),
                  ]}
                  onChange={(slug) => {
                    const room = areas.find((a) => a.slug === slug);
                    // חדר בשרי/חלבי: המנה מקבלת את האגף שלו (אלא אם היא פרווה)
                    setForm((f) => ({
                      ...f,
                      area_slug: slug,
                      kashrut: room?.kashrut && f.kashrut !== 'parve' ? room.kashrut : f.kashrut,
                    }));
                  }}
                />
              </div>
              <div className="field">
                <span>בשרי / חלבי / פרווה</span>
                <Select
                  label="בשרי, חלבי או פרווה"
                  value={form.kashrut}
                  onChange={(v) => setForm((f) => ({ ...f, kashrut: v }))}
                  options={[
                    { value: 'meat', label: 'בשרי' },
                    { value: 'dairy', label: 'חלבי' },
                    { value: 'parve', label: 'פרווה' },
                  ]}
                />
              </div>
              <label className="field">
                כמות / גודל תבנית
                <input
                  value={form.yield_text}
                  onChange={set('yield_text')}
                  placeholder={'לדוגמה: תבנית עגולה 24 ס"מ'}
                />
              </label>
              <label className="field">
                זמן הכנה
                <input value={form.prep_text} onChange={set('prep_text')} maxLength={60} placeholder="לדוגמה: 40 דקות, שעה וחצי, 5 שעות" />
              </label>
            </div>
            <label className="field">
              תיאור קצר, כמו בתפריט של מסעדה
              <input
                value={form.description}
                onChange={set('description')}
                placeholder="לדוגמה: לחם חם מהתנור, שמן זית וזעתר"
              />
            </label>
            <p className="muted field-hint">
              טיפ: שורה שמסתיימת בנקודתיים היא כותרת משנה, למשל &quot;לבסיס:&quot; או &quot;טיפים:&quot;. היא תופיע באתר
              ככותרת, ולא כעוד רכיב או שלב.
            </p>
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
              {/* div ולא label: רק לחיצה על הכפתור עצמו פותחת את בחירת הקובץ */}
              <div className="field" style={{ flex: '1 1 260px' }}>
                <span>תמונה (לא חובה – בלי תמונה תוצג תמונת ברירת מחדל)</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={onRecipeImage}
                  disabled={busy}
                  aria-label="בחירת תמונה למנה"
                />
              </div>
              <EnhanceToggle enhance={enhance} onChange={toggleEnhance} />
              {form.image_url ? (
                <span className="thumb-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageSrc(form.image_url)} alt="" className="thumb" style={{ width: 96, height: 96 }} />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setForm((f) => ({ ...f, image_url: '', is_published: publishTouched ? f.is_published : false }))}
                  >
                    הסרת התמונה
                  </button>
                </span>
              ) : null}
            </div>
            <PairingPicker
              recipes={recipes}
              selfId={editingId}
              kashrut={form.kashrut}
              areaSlug={form.area_slug}
              areaKashrut={areas.find((a) => a.slug === form.area_slug)?.kashrut}
              areaName={areas.find((a) => a.slug === form.area_slug)?.name_he}
              value={form.pairing_ids}
              onChange={(ids) => setForm((f) => ({ ...f, pairing_ids: ids }))}
            />
            <label className="check">
              <input type="checkbox" checked={form.is_chef_selection} onChange={set('is_chef_selection')} />
              <span>ספיישל השף: המנה תופיע ראשונה בתפריט ובעמוד ספיישל השף</span>
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => {
                  setPublishTouched(true);
                  setForm((f) => ({ ...f, is_published: e.target.checked }));
                }}
              />
              <span>מוצג לציבור. בלי סימון המנה נשמרת כטיוטה, ורק אתם רואים אותה בניהול. מנה חדשה בלי תמונה מתחילה כטיוטה, וכשמעלים תמונה זה מסומן לבד</span>
            </label>
            <div className="row">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {editingId ? 'שמירת שינויים' : 'הוספה לתפריט'}
              </button>
              {editingId ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY);
                    setPublishTouched(false);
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
            <div className="form-grid">
              <label className="field">
                חיפוש לפי שם
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
              </label>
              <div className="field">
                <span>קטגוריה</span>
                <Select
                  label="סינון לפי קטגוריה"
                  value={filterCat}
                  onChange={setFilterCat}
                  options={[{ value: '', label: 'הכול' }, ...categories.map((c) => ({ value: c.name, label: c.name }))]}
                />
              </div>
            </div>
            <ul className="admin-list">
              {recipes
                .filter((r) => (!filterCat || r.category === filterCat) && r.title.includes(search.trim()))
                .map((r) => (
                <li key={r.id}>
                  <div className="row">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageSrc(r.image_url)} alt="" className="thumb" />
                    <span>
                      {r.title}{' '}
                      <span className="muted">
                        · {r.category}
                        {r.area_slug ? ` · ${areaName(r.area_slug)}` : ''}
                        {r.is_chef_selection ? ' · ספיישל השף' : ''}
                      </span>
                      {!r.is_published ? <span className="draft-badge">טיוטה – לא מוצג</span> : null}
                      {!r.image_url ? <span className="draft-badge">בלי תמונה</span> : null}
                    </span>
                  </div>
                  <div className="row">
                    <a href={`/menu/${r.id}`} className="btn" target="_blank" rel="noreferrer">
                      צפייה
                    </a>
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
        </>
      ) : null}

      {tab === 'activity' ? <ActivityPanel api={api} /> : null}
      {tab === 'users' ? <UsersPanel api={api} /> : null}
      {tab === 'settings' ? <SettingsPanel api={api} token={token} onMessage={setMessage} /> : null}
      {tab === 'collections' ? <CollectionsPanel api={api} recipes={recipes} /> : null}

      {tab === 'categories' ? (
        <CategoriesPanel categories={categories} api={api} run={run} reload={load} busy={busy} />
      ) : null}

      {tab === 'areas' ? (
        <div className="panel">
          <EnhanceToggle enhance={enhance} onChange={toggleEnhance} />
        </div>
      ) : null}

      {tab === 'areas'
        ? areas.map((a) => (
            <AreaPanel
              key={a.slug}
              area={a}
              api={api}
              run={run}
              uploadImage={(file) => uploadImage(file, 'room')}
              busy={busy}
            />
          ))
        : null}
    </div>
  );
}

// ---------- קטגוריות ----------
function CategoriesPanel({ categories, api, run, reload, busy }) {
  const [name, setName] = useState('');
  const [drafts, setDrafts] = useState({});

  useEffect(() => {
    setDrafts(Object.fromEntries(categories.map((c) => [c.id, { name: c.name, sort_order: c.sort_order }])));
  }, [categories]);

  const changed = (c) => drafts[c.id] && (drafts[c.id].name !== c.name || Number(drafts[c.id].sort_order) !== c.sort_order);

  return (
    <section className="panel" aria-labelledby="cat-title">
      <h2 id="cat-title" style={{ fontSize: 24 }}>
        קטגוריות בתפריט
      </h2>
      <p className="muted">
        הקטגוריות מופיעות בתפריט לפי המספר שבעמודה &quot;סדר&quot;, מהקטן לגדול. קטגוריה שלא מתאימה לכם אפשר למחוק.
      </p>
      <ul className="admin-list">
        {categories.map((c) => (
          <li key={c.id}>
            <div className="row" style={{ flex: '1 1 320px' }}>
              <label className="field" style={{ width: 90 }}>
                <span className="sr-only">סדר של {c.name}</span>
                <input
                  type="number"
                  value={drafts[c.id]?.sort_order ?? c.sort_order}
                  onChange={(e) => setDrafts((d) => ({ ...d, [c.id]: { ...d[c.id], sort_order: e.target.value } }))}
                />
              </label>
              <label className="field" style={{ flex: 1 }}>
                <span className="sr-only">שם הקטגוריה</span>
                <input
                  value={drafts[c.id]?.name ?? c.name}
                  onChange={(e) => setDrafts((d) => ({ ...d, [c.id]: { ...d[c.id], name: e.target.value } }))}
                />
              </label>
              <span className="muted">{c.recipe_count} מנות</span>
            </div>
            <div className="row">
              <button
                type="button"
                className="btn"
                disabled={busy || !changed(c)}
                onClick={() =>
                  run(async () => {
                    await api(`/api/categories/${c.id}`, {
                      method: 'PUT',
                      body: JSON.stringify({ name: drafts[c.id].name, sort_order: Number(drafts[c.id].sort_order) }),
                    });
                    await reload();
                  }, 'הקטגוריה עודכנה')
                }
              >
                שמירה
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={busy || c.recipe_count > 0}
                title={c.recipe_count > 0 ? 'אפשר למחוק רק קטגוריה ריקה' : undefined}
                onClick={() => {
                  if (!window.confirm(`למחוק את הקטגוריה "${c.name}"?`)) return;
                  run(async () => {
                    await api(`/api/categories/${c.id}`, { method: 'DELETE' });
                    await reload();
                  }, 'הקטגוריה נמחקה');
                }}
              >
                מחיקה
              </button>
            </div>
          </li>
        ))}
      </ul>
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await run(async () => {
            await api('/api/categories', { method: 'POST', body: JSON.stringify({ name }) });
            await reload();
          }, 'הקטגוריה נוספה בסוף התפריט');
          if (ok) setName('');
        }}
      >
        <label className="field" style={{ flex: '1 1 240px' }}>
          קטגוריה חדשה
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="לדוגמה: מהגריל" required />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy} style={{ alignSelf: 'flex-end' }}>
          הוספה
        </button>
      </form>
    </section>
  );
}

// ---------- חדר אחד: טקסטים, תמונה ראשית וגלריה ----------
function AreaPanel({ area, api, run, uploadImage, busy }) {
  const [detail, setDetail] = useState(null);
  const [description, setDescription] = useState(area.description);
  const [about, setAbout] = useState(area.about || '');

  const reload = useCallback(async () => {
    const d = await api(`/api/areas/${area.slug}`);
    setDetail(d);
    setDescription(d.description);
    setAbout(d.about || '');
  }, [api, area.slug]);

  useEffect(() => {
    reload().catch((err) => console.error('[KRIMEAL]', err));
  }, [reload]);

  const current = detail || area;

  return (
    <section className="panel" aria-labelledby={`area-${area.slug}`}>
      <h2 id={`area-${area.slug}`} style={{ fontSize: 24 }}>
        {area.name_he} <span className="muted latin">{area.name_en}</span>
      </h2>

      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await api(`/api/areas/${area.slug}`, { method: 'PUT', body: JSON.stringify({ description, about }) });
            await reload();
          }, `${area.name_he} עודכן`);
        }}
      >
        <label className="field">
          משפט קצר (מופיע בדף הבית)
          <input value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label className="field" style={{ gridColumn: '1 / -1' }}>
          טקסט לעמוד של החדר
          <textarea value={about} onChange={(e) => setAbout(e.target.value)} />
        </label>
        <div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            שמירת הטקסטים
          </button>
        </div>
      </form>

      <div className="row">
        {current.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageSrc(current.image_url)} alt="" className="thumb" style={{ width: 120, height: 90 }} />
        ) : (
          <div className="thumb" style={{ width: 120, height: 90 }} />
        )}
        <div className="field" style={{ flex: '1 1 240px' }}>
          <span>תמונה ראשית (בדף הבית ובראש העמוד)</span>
          <input
            aria-label="תמונה ראשית"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              run(async () => {
                const url = await uploadImage(file);
                await api(`/api/areas/${area.slug}`, { method: 'PUT', body: JSON.stringify({ image_url: url }) });
                await reload();
              }, 'התמונה הראשית עודכנה');
            }}
          />
        </div>
      </div>

      <h3 style={{ fontSize: 19 }}>גלריה ({detail?.images.length ?? 0} תמונות)</h3>
      <div className="field">
        <span>הוספת תמונות (אפשר לבחור כמה בבת אחת)</span>
        <input
          aria-label="הוספת תמונות לגלריה"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = '';
            if (!files.length) return;
            run(async () => {
              for (const file of files) {
                const url = await uploadImage(file);
                await api(`/api/areas/${area.slug}/images`, { method: 'POST', body: JSON.stringify({ image_url: url }) });
              }
              await reload();
            }, `נוספו ${files.length} תמונות לגלריה`);
          }}
        />
      </div>
      {detail?.images.length ? (
        <ul className="gallery-admin">
          {detail.images.map((img) => (
            <li key={img.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageSrc(img.image_url)} alt={img.caption || ''} />
              <button
                type="button"
                className="btn btn-danger"
                disabled={busy}
                onClick={() => {
                  if (!window.confirm('למחוק את התמונה מהגלריה?')) return;
                  run(async () => {
                    await api(`/api/areas/${area.slug}/images/${img.id}`, { method: 'DELETE' });
                    await reload();
                  }, 'התמונה נמחקה');
                }}
              >
                מחיקה
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

// ---------- שיפור תמונות אוטומטי ----------
function EnhanceToggle({ enhance, onChange }) {
  return (
    <label className="check enhance-toggle">
      <input type="checkbox" checked={enhance} onChange={(e) => onChange(e.target.checked)} />
      <span>
        שיפור תמונה אוטומטי לפני ההעלאה: תאורה, צבעים, חדות והבלטת המנה
        <span className="muted"> (התמונה נשארת שלכם, רק נראית מוגשת יותר)</span>
      </span>
    </label>
  );
}
