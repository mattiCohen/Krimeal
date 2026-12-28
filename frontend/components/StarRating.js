'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { API_URL } from '@/lib/api';
import { useAuth } from './AuthProvider';

const STAR = 'M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z';

// כוכבים לתצוגה בלבד (גם בכרטיסים). value יכול להיות עשרוני, למשל 4.5
export function Stars({ value, size = 16 }) {
  return (
    <span className="stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.max(0, Math.min(1, value - (n - 1)));
        return (
          <svg key={n} viewBox="0 0 24 24" width={size} height={size}>
            <defs>
              <linearGradient id={`s${n}-${Math.round(fill * 100)}`} x1="1" x2="0" y1="0" y2="0">
                <stop offset={fill} stopColor="currentColor" />
                <stop offset={fill} stopColor="transparent" />
              </linearGradient>
            </defs>
            <path d={STAR} fill={`url(#s${n}-${Math.round(fill * 100)})`} stroke="currentColor" strokeWidth="1.4" />
          </svg>
        );
      })}
    </span>
  );
}

// בדף המנה: הממוצע, ולמחוברים – אפשרות לדרג
export default function StarRating({ recipeId }) {
  const { user, token } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [data, setData] = useState({ avg: 0, count: 0, mine: 0, raters: [] });
  const [showRaters, setShowRaters] = useState(false);
  const [hover, setHover] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/api/recipes/${recipeId}/rating`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => d && setData(d))
      .catch((err) => console.error('[KRIMEAL] טעינת הדירוג נכשלה', err));
  }, [recipeId, token]);

  async function rate(stars) {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(pathname || '/')}`);
      return;
    }
    setError('');
    const before = data;
    setData((d) => ({ ...d, mine: stars }));
    try {
      const res = await fetch(`${API_URL}/api/recipes/${recipeId}/rating`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ stars }),
      });
      if (!res.ok) throw new Error(`API ${res.status}`);
      setData(await res.json());
    } catch (err) {
      console.error('[KRIMEAL] שמירת הדירוג נכשלה', err);
      setData(before);
      setError('הדירוג לא נשמר. נסו שוב');
    }
  }

  const shown = hover || data.mine;

  return (
    <div className="rating">
      <div className="rating-summary">
        <Stars value={data.avg} size={20} />
        <span>
          {data.count ? (
            <>
              <strong>{data.avg.toFixed(1)}</strong> · {data.count === 1 ? 'דירוג אחד' : `${data.count} דירוגים`}
            </>
          ) : (
            'עוד אין דירוגים'
          )}
        </span>
        {data.raters?.length ? (
          <button type="button" className="raters-toggle" aria-expanded={showRaters} onClick={() => setShowRaters((v) => !v)}>
            {showRaters ? 'הסתרה' : 'מי דירג?'}
          </button>
        ) : null}
      </div>

      {showRaters && data.raters?.length ? (
        <ul className="raters">
          {data.raters.map((r, i) => (
            <li key={i}>
              <span className="rater-name">{r.name}</span>
              {r.is_chef ? <span className="chef-badge">השפים · בעלי המסעדה</span> : null}
              <Stars value={r.stars} size={14} />
            </li>
          ))}
        </ul>
      ) : null}

      <div className="rating-pick">
        <span className="muted">{data.mine ? 'הדירוג שלכם:' : 'דרגו את המנה:'}</span>
        <span className="rating-buttons" role="radiogroup" aria-label="דירוג המנה" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={data.mine === n}
              aria-label={`${n} כוכבים`}
              className={n <= shown ? 'star-btn is-on' : 'star-btn'}
              onMouseEnter={() => setHover(n)}
              onFocus={() => setHover(n)}
              onBlur={() => setHover(0)}
              onClick={() => rate(n)}
            >
              <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
                <path d={STAR} fill={n <= shown ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </button>
          ))}
        </span>
      </div>
      {error ? <p className="alert">{error}</p> : null}
    </div>
  );
}
