'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from './AuthProvider';
import { useFavorites } from './FavoritesProvider';

// לב על התמונה. אורח שלוחץ עובר להתחברות וחוזר לאותו עמוד
export default function HeartButton({ recipeId, title, withLabel = false, className = '' }) {
  const { user } = useAuth();
  const { ids, toggle } = useFavorites();
  const router = useRouter();
  const pathname = usePathname();
  const on = ids.has(recipeId);

  const label = on ? `הסרת ${title} מהמועדפים` : `הוספת ${title} למועדפים`;

  return (
    <button
      type="button"
      className={`heart${on ? ' is-on' : ''}${withLabel ? ' heart-labeled' : ''} ${className}`}
      aria-pressed={on}
      aria-label={withLabel ? undefined : label}
      title={label}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) {
          router.push(`/login?next=${encodeURIComponent(pathname || '/')}`);
          return;
        }
        toggle(recipeId);
      }}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
          d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"
          fill={on ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      {withLabel ? <span>{on ? 'במועדפים שלי' : 'הוספה למועדפים'}</span> : null}
    </button>
  );
}
