'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { countItems, readList, SHOPPING_EVENT } from '@/lib/shopping';
import { CartIcon } from './Icons';

// בכותרת: קישור לרשימת הקניות, עם מספר הפריטים שנשארו
export default function ShoppingLink() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(countItems(readList()));
    sync();
    window.addEventListener(SHOPPING_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SHOPPING_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <Link href="/shopping-list" className="shopping-link" aria-label={`רשימת הקניות${count ? ` – ${count} פריטים` : ''}`}>
      <CartIcon />{count ? <span className="nav-badge">{count > 99 ? '99+' : count}</span> : null}
    </Link>
  );
}
