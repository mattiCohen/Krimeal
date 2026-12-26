'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { API_URL } from '@/lib/api';
import { useAuth } from './AuthProvider';

const FavoritesContext = createContext(null);

// שומר אילו מנות המשתמש סימן בלב, ומעדכן מול השרת
export function FavoritesProvider({ children }) {
  const { token, user } = useAuth();
  const [ids, setIds] = useState(() => new Set());

  useEffect(() => {
    if (!token || !user?.id) {
      setIds(new Set());
      return;
    }
    fetch(`${API_URL}/api/favorites/ids`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => (res.ok ? res.json() : []))
      .then((list) => setIds(new Set(list)))
      .catch((err) => console.error('[KRIMEAL] טעינת המועדפים נכשלה', err));
  }, [token, user?.id]);

  // מחליף מצב מיד במסך, ומחזיר אחורה אם השרת נכשל
  const toggle = useCallback(
    async (recipeId) => {
      const wasOn = ids.has(recipeId);
      const flip = (on) =>
        setIds((prev) => {
          const next = new Set(prev);
          if (on) next.add(recipeId);
          else next.delete(recipeId);
          return next;
        });
      flip(!wasOn);
      try {
        const res = await fetch(`${API_URL}/api/favorites/${recipeId}`, {
          method: wasOn ? 'DELETE' : 'PUT',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(`API ${res.status}`);
      } catch (err) {
        console.error('[KRIMEAL] עדכון המועדפים נכשל', err);
        flip(wasOn);
      }
    },
    [ids, token],
  );

  return <FavoritesContext.Provider value={{ ids, toggle }}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside FavoritesProvider');
  return ctx;
}
