'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { API_URL } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import { useFavorites } from '@/components/FavoritesProvider';
import RecipeCard from '@/components/RecipeCard';
import SectionTitle from '@/components/SectionTitle';

export default function FavoritesPage() {
  const { ready, token, user } = useAuth();
  const { ids } = useFavorites();
  const [recipes, setRecipes] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    fetch(`${API_URL}/api/favorites`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (!res.ok) throw new Error(`API ${res.status}`);
        setRecipes(await res.json());
      })
      .catch((err) => {
        console.error('[KRIMEAL] טעינת המועדפים נכשלה', err);
        setError('לא הצלחנו לטעון את המועדפים. נסו לרענן');
      });
  }, [token]);

  if (!ready) return null;

  // מנה שהלב שלה הוסר כאן נעלמת מיד מהרשימה
  const shown = (recipes || []).filter((r) => ids.has(r.id));

  return (
    <section className="section">
      <div className="container">
        <SectionTitle eyebrow="FAVORITES" title="המועדפים שלי" />
        {!user ? (
          <div className="empty">
            <p>כדי לשמור מנות אהובות צריך להתחבר.</p>
            <Link href="/login?next=/favorites" className="btn btn-primary">
              התחברות
            </Link>
          </div>
        ) : error ? (
          <p className="empty">{error}</p>
        ) : recipes === null ? (
          <p className="empty">טוען…</p>
        ) : shown.length === 0 ? (
          <div className="empty">
            <p>עוד לא סימנתם מנות. לחצו על הלב שעל התמונה של מנה שאתם אוהבים.</p>
            <Link href="/menu" className="btn">
              לתפריט
            </Link>
          </div>
        ) : (
          <div className="grid">
            {shown.map((r) => (
              <RecipeCard key={r.id} recipe={r} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
