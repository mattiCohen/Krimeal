'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toSections } from '@/lib/text';
import { scaleLine } from '@/lib/scale';
import { addRecipe } from '@/lib/shopping';
import { findTimers, formatClock } from '@/lib/times';
import { getTimerSound, startAlarm, stopAlarm } from '@/lib/alarm';
import ReadAloud from './ReadAloud';
import { BagIcon, BellIcon, ChainIcon, ChefIcon, CheckIcon, ClockIcon, PrinterIcon, WhatsAppIcon } from './Icons';

const FACTORS = [
  [0.5, 'חצי'],
  [1, 'רגיל'],
  [2, 'כפול'],
  [3, 'פי 3'],
];

function Timer({ label, minutes }) {
  const [left, setLeft] = useState(null); // שניות שנשארו, null = לא התחיל
  const [paused, setPaused] = useState(false);
  const [ringing, setRinging] = useState(false);

  useEffect(() => {
    if (left === null || paused || left <= 0) return undefined;
    const t = setTimeout(() => {
      const next = left - 1;
      setLeft(next);
      if (next === 0) {
        setRinging(true);
        getTimerSound().then((sound) => startAlarm(sound));
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [left, paused]);

  // יוצאים מהעמוד – מפסיקים לצלצל
  useEffect(() => () => stopAlarm(), []);

  const turnOff = () => {
    stopAlarm();
    setRinging(false);
    setLeft(null);
  };

  if (left === null) {
    return (
      <button type="button" className="timer-btn" onClick={() => setLeft(minutes * 60)}>
        <ClockIcon size={16} /> טיימר {label}
      </button>
    );
  }
  return (
    <>
      <span className={left === 0 ? 'timer is-done' : 'timer'} role="timer" aria-live="polite">
        <strong>{left === 0 ? 'הזמן נגמר!' : formatClock(left)}</strong>
        {left > 0 ? (
          <button type="button" className="mini-btn" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'המשך' : 'השהיה'}>
            {paused ? '▶' : '❚❚'}
          </button>
        ) : null}
        <button type="button" className="mini-btn" onClick={turnOff} aria-label="איפוס הטיימר">
          ✕
        </button>
      </span>
      {ringing ? (
        <div className="alarm" role="alertdialog" aria-modal="true" aria-label="הטיימר נגמר">
          <div className="alarm-card">
            <span className="alarm-bell" aria-hidden="true">
              <BellIcon size={56} />
            </span>
            <h2>הזמן נגמר!</h2>
            <p>טיימר {label}</p>
            <button type="button" className="btn btn-primary alarm-off" onClick={turnOff} autoFocus>
              כיבוי
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

// מצב בישול: מסך מלא, שלב אחד בכל פעם, טיימרים, והמסך לא נכבה
function CookingMode({ title, steps, ingredients, onClose }) {
  const flat = useMemo(
    () => toSections(steps).flatMap((sec) => sec.items.map((text) => ({ text, group: sec.title }))),
    [steps],
  );
  const [i, setI] = useState(0);
  const [showIng, setShowIng] = useState(false);
  const lock = useRef(null);

  useEffect(() => {
    const request = async () => {
      try {
        if ('wakeLock' in navigator) lock.current = await navigator.wakeLock.request('screen');
      } catch {
        /* הדפדפן לא תומך */
      }
    };
    request();
    const onVisible = () => document.visibilityState === 'visible' && request();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') setI((n) => Math.min(n + 1, flat.length - 1));
      if (e.key === 'ArrowRight') setI((n) => Math.max(n - 1, 0));
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      lock.current?.release?.().catch(() => {});
    };
  }, [flat.length, onClose]);

  const step = flat[i];
  return (
    <div className="cook" role="dialog" aria-modal="true" aria-label={`מצב בישול: ${title}`}>
      <div className="cook-top">
        <button type="button" className="btn btn-sm" onClick={onClose}>
          ✕ יציאה
        </button>
        <span className="cook-title">{title}</span>
        <ReadAloud
          compact
          label={showIng ? 'הקראת הרכיבים' : 'הקראת השלב'}
          autoKey={`${showIng}-${i}`}
          sections={
            showIng
              ? [{ title: 'רכיבים', lines: ingredients }]
              : step
                ? [{ title: `שלב ${i + 1}`, lines: [step.text] }]
                : []
          }
        />
        <button type="button" className="btn btn-sm" aria-expanded={showIng} onClick={() => setShowIng((v) => !v)}>
          {showIng ? 'חזרה לשלבים' : 'רכיבים'}
        </button>
      </div>

      {showIng ? (
        <ul className="cook-ingredients">
          {ingredients.map((line, n) => (
            <li key={n}>{line}</li>
          ))}
        </ul>
      ) : step ? (
        <div className="cook-step">
          <p className="cook-count">
            שלב {i + 1} מתוך {flat.length}
            {step.group ? ` · ${step.group}` : ''}
          </p>
          <p className="cook-text">{step.text}</p>
          <div className="cook-timers">
            {findTimers(step.text).map((t, n) => (
              <Timer key={`${i}-${n}`} label={t.label} minutes={t.minutes} />
            ))}
          </div>
        </div>
      ) : (
        <p className="cook-text">אין שלבים במתכון הזה.</p>
      )}

      {!showIng ? (
        <div className="cook-nav">
          <button type="button" className="btn" disabled={i === 0} onClick={() => setI((n) => n - 1)}>
            → הקודם
          </button>
          {i < flat.length - 1 ? (
            <button type="button" className="btn btn-primary" onClick={() => setI((n) => n + 1)}>
              הבא ←
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onClose}>
              בתיאבון! ✓
            </button>
          )}
        </div>
      ) : null}
      <p className="muted cook-hint">המסך נשאר דולק בזמן הבישול</p>
    </div>
  );
}

// בדף המנה: שינוי כמויות, רכיבים ושלבים, רשימת קניות, מצב בישול, שיתוף והדפסה
export default function RecipeTools({ recipe }) {
  const [factor, setFactor] = useState(1);
  const [cooking, setCooking] = useState(false);
  const [added, setAdded] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href.split('#')[0]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('העתיקו את הקישור:', window.location.href.split('#')[0]);
    }
  }

  const scaled = recipe.ingredients.map((l) => scaleLine(l, factor));
  const itemsOnly = toSections(scaled).flatMap((s) => s.items);

  function share() {
    const url = window.location.href;
    const text = `${recipe.title} – מתכון מ-KRIMEAL\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  return (
    <>
      <div className="recipe-toolbar no-print">
        <div className="toolbar-main">
          <button type="button" className="btn btn-sm btn-primary" onClick={() => setCooking(true)}>
            <ChefIcon size={18} /> מצב בישול
          </button>
          <ReadAloud
            sections={[
              { title: recipe.title, lines: [recipe.description || ''].filter(Boolean) },
              ...toSections(scaled).map((sec, i) => ({
                title: i === 0 ? `רכיבים${sec.title ? `. ${sec.title}` : ''}` : sec.title,
                lines: sec.items,
              })),
              ...toSections(recipe.steps).map((sec, i) => ({
                title: i === 0 ? `אופן ההכנה${sec.title ? `. ${sec.title}` : ''}` : sec.title,
                lines: sec.items.map((t, n) => `שלב ${n + 1}, ${t}`),
              })),
            ]}
          />
        </div>

        <div className="toolbar-side">
          <div className="segmented" role="group" aria-label="כמות">
            {FACTORS.map(([f, label]) => (
              <button key={f} type="button" className={factor === f ? 'is-on' : ''} aria-pressed={factor === f} onClick={() => setFactor(f)}>
                {label}
              </button>
            ))}
          </div>
          <span className="toolbar-sep" aria-hidden="true" />
          {added ? (
            <Link href="/shopping-list" className="icon-btn is-done" title="נוסף לרשימת הקניות – לרשימה" aria-label="נוסף לרשימת הקניות. מעבר לרשימה">
              <CheckIcon size={22} />
            </Link>
          ) : (
            <button
              type="button"
              className="icon-btn"
              disabled={!itemsOnly.length}
              title={itemsOnly.length ? 'הוספה לרשימת הקניות' : 'אין רכיבים במתכון הזה'}
              aria-label="הוספה לרשימת הקניות"
              onClick={() => {
                if (!itemsOnly.length) return;
                addRecipe({ recipeId: recipe.id, title: recipe.title, factor, items: itemsOnly });
                setAdded(true);
              }}
            >
              <BagIcon size={24} />
            </button>
          )}
          <button type="button" className="icon-btn" onClick={share} title="שיתוף בוואטסאפ" aria-label="שיתוף בוואטסאפ">
            <WhatsAppIcon size={24} />
          </button>
          <button type="button" className={copied ? 'icon-btn is-done' : 'icon-btn'} onClick={copyLink} title={copied ? 'הקישור הועתק' : 'העתקת קישור'} aria-label="העתקת קישור">
            {copied ? <CheckIcon size={22} /> : <ChainIcon size={24} />}
          </button>
          <button type="button" className="icon-btn" onClick={() => window.print()} title="הדפסה" aria-label="הדפסה">
            <PrinterIcon size={24} />
          </button>
        </div>
        {copied || added ? (
          <p className="toolbar-note" role="status">
            {copied ? 'הקישור הועתק ✓' : 'נוסף לרשימת הקניות ✓ (לחיצה על ✓ פותחת את הרשימה)'}
          </p>
        ) : null}
      </div>

      <div className="recipe-body">
        <section className="ingredients" aria-labelledby="ing-title">
          <h2 id="ing-title">
            רכיבים{factor !== 1 ? <span className="muted scale-note"> (כמות {FACTORS.find(([f]) => f === factor)[1]})</span> : null}
          </h2>
          {toSections(scaled).map((sec, i) => (
            <div key={i} className="recipe-group">
              {sec.title ? <h3 className="recipe-subtitle">{sec.title}</h3> : null}
              {sec.items.length ? (
                <ul>
                  {sec.items.map((item, j) => (
                    <li key={j}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </section>
        <section className="steps" aria-labelledby="steps-title">
          <h2 id="steps-title">אופן ההכנה</h2>
          {toSections(recipe.steps).map((sec, i) => (
            <div key={i} className="recipe-group">
              {sec.title ? <h3 className="recipe-subtitle">{sec.title}</h3> : null}
              {sec.items.length ? (
                <ol>
                  {sec.items.map((step, j) => (
                    <li key={j}>{step}</li>
                  ))}
                </ol>
              ) : null}
            </div>
          ))}
        </section>
      </div>

      {cooking ? (
        <CookingMode title={recipe.title} steps={recipe.steps} ingredients={itemsOnly} onClose={() => setCooking(false)} />
      ) : null}
    </>
  );
}
