'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

// חזרה לתפריט בדיוק לאותו מקום ולאותה קטגוריה שבה הייתם.
// אם הגעתם מהתפריט – חוזרים אחורה בהיסטוריה (הדפדפן זוכר את מקום הגלילה).
// אחרת (למשל קישור ישיר למתכון) – עוברים לקטגוריה של המנה בתפריט.
export default function BackToMenu({ categoryAnchor }) {
  const router = useRouter();
  const fallback = categoryAnchor ? `/menu#${categoryAnchor}` : '/menu';

  function onClick(e) {
    try {
      const ref = document.referrer ? new URL(document.referrer) : null;
      const cameFromSite = ref && ref.origin === window.location.origin;
      if (cameFromSite && window.history.length > 1) {
        e.preventDefault();
        router.back();
      }
    } catch {
      /* ממשיכים לקישור הרגיל */
    }
  }

  return (
    <Link href={fallback} className="back-link" onClick={onClick}>
      → חזרה לתפריט
    </Link>
  );
}
