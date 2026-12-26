'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from './AuthProvider';

// בכותרת: "התחברות" לאורחים, שם + יציאה למחוברים, וכפתור ניהול רק לשפים
export default function UserMenu() {
  const { ready, user, isAdmin, logout } = useAuth();
  const pathname = usePathname();

  if (!ready) return <span className="user-menu" aria-hidden="true" />;

  if (!user) {
    const next = pathname && pathname !== '/login' ? `?next=${encodeURIComponent(pathname)}` : '';
    return (
      <span className="user-menu">
        <Link href={`/login${next}`} className="btn btn-sm">
          התחברות
        </Link>
      </span>
    );
  }

  return (
    <span className="user-menu">
      <span className="user-hello">שלום, {user.name}</span>
      <Link href="/favorites" className="btn btn-sm" aria-label="המועדפים שלי">
        ♥ המועדפים
      </Link>
      {isAdmin ? (
        <Link href="/admin" className="btn btn-sm btn-primary">
          ניהול
        </Link>
      ) : null}
      <button type="button" className="btn btn-sm" onClick={logout}>
        יציאה
      </button>
    </span>
  );
}
