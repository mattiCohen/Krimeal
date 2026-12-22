'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// "מקומות ישיבה" בסרגל העליון: לחיצה פותחת את רשימת החדרים
export default function SeatingMenu({ areas }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const pathname = usePathname();

  // נסגר במעבר עמוד
  useEffect(() => setOpen(false), [pathname]);

  // נסגר בלחיצה מחוץ לתפריט או ב-Esc
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const active = pathname.startsWith('/areas/');

  return (
    <div className="dropdown" ref={ref}>
      <button
        type="button"
        className={`dropdown-toggle${active ? ' is-active' : ''}`}
        aria-expanded={open}
        aria-controls="seating-menu"
        onClick={() => setOpen((v) => !v)}
      >
        מקומות ישיבה
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="dropdown-caret">
          <path d="M2 4.5 6 8l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
      {open ? (
        <ul id="seating-menu" className="dropdown-menu">
          {areas.map((a) => (
            <li key={a.slug}>
              <Link href={`/areas/${a.slug}`} aria-current={pathname === `/areas/${a.slug}` ? 'page' : undefined}>
                {a.name_he}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
