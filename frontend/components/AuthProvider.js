'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { API_URL } from '@/lib/api';

const STORAGE_KEY = 'krimeal-auth';
const AuthContext = createContext(null);

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

function save(session) {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* אין גישה לאחסון */
  }
}

// שליחת בקשה לשרת, עם הודעת שגיאה ברורה
async function post(path, body) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (err) {
    console.error(`[KRIMEAL] POST ${API_URL}${path}: אין חיבור לשרת`, err);
    throw new Error('אין חיבור לשרת. נסו שוב בעוד רגע');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error(`[KRIMEAL] POST ${path} → ${res.status}`, data);
    throw new Error(data.error || 'משהו השתבש');
  }
  return data;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null); // { token, user }
  const [ready, setReady] = useState(false);

  const apply = useCallback((s) => {
    save(s);
    setSession(s);
  }, []);

  // בטעינה: לוקחים את ההתחברות השמורה ומוודאים מול השרת שהיא עדיין בתוקף
  useEffect(() => {
    const saved = readSaved();
    if (!saved?.token) {
      setReady(true);
      return;
    }
    setSession(saved);
    setReady(true);
    fetch(`${API_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${saved.token}` } })
      .then(async (res) => {
        if (res.status === 401) apply(null);
        else if (res.ok) {
          const { user } = await res.json();
          apply({ token: saved.token, user });
        }
      })
      .catch(() => {
        /* בלי חיבור: נשארים עם מה שנשמר */
      });
  }, [apply]);

  const value = {
    ready,
    token: session?.token || '',
    user: session?.user || null,
    isAdmin: session?.user?.role === 'admin',
    login: async (email, password) => apply(await post('/api/auth/login', { email, password })),
    register: async (name, email, password) => apply(await post('/api/auth/register', { name, email, password })),
    loginWithGoogle: async (credential) => apply(await post('/api/auth/google', { credential })),
    logout: () => apply(null),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
