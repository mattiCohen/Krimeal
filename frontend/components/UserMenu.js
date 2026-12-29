'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { API_URL } from '@/lib/api';
import { useAuth } from './AuthProvider';

// בכותרת: "התחברות" לאורחים, שם + יציאה למחוברים, וכפתור ניהול רק לשפים
export default function UserMenu() {
  const { ready, user, isAdmin, logout, token } = useAuth();
  const pathname = usePathname();
  const [fresh, setFresh] = useState(0);

  // לשפים: כמה תגובות ודירוגים חדשים מחכים (נבדק בכל מעבר עמוד ופעם בדקה)
  useEffect(() => {
    if (!isAdmin || !token) {
      setFresh(0);
      return undefined;
    }
    const check = () =>
      fetch(`${API_URL}/api/activity/count`, { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => (res.ok ? res.json() : { count: 0 }))
        .then((d) => setFresh(d.count || 0))
        .catch(() => {});
    check();
    const timer = setInterval(check, 60000);
    const onSeen = () => setFresh(0);
    window.addEventListener('krimeal-activity-seen', onSeen);
    return () => {
      clearInterval(timer);
      window.removeEventListener('krimeal-activity-seen', onSeen);
    };
  }, [isAdmin, token, pathname]);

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
        <Link
          href={fresh ? '/admin?tab=activity' : '/admin'}
          className="btn btn-sm btn-primary"
          aria-label={fresh ? `ניהול – ${fresh} הודעות חדשות` : 'ניהול'}
        >
          ניהול
          {fresh ? <span className="nav-badge">{fresh > 99 ? '99+' : fresh}</span> : null}
        </Link>
      ) : null}
      <button type="button" className="btn btn-sm" onClick={logout}>
        יציאה
      </button>
    </span>
  );
}
