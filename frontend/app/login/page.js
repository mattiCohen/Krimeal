'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import GoogleButton from '@/components/GoogleButton';

// מחזירים רק לעמודים באתר עצמו
function safeNext(value) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/';
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const { ready, user, login, register, loginWithGoogle } = useAuth();

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (ready && user) router.replace(next);
  }, [ready, user, next, router]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const onGoogle = useCallback((credential) => run(() => loginWithGoogle(credential)), [loginWithGoogle]);
  const onGoogleError = useCallback((msg) => setError(msg), []);

  return (
    <div className="auth-page">
      <div className="panel auth-panel">
        <div className="tabs" role="tablist" aria-label="התחברות או הרשמה">
          {[
            ['login', 'התחברות'],
            ['register', 'הרשמה'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              className={mode === id ? 'tab is-active' : 'tab'}
              onClick={() => {
                setMode(id);
                setError('');
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <h1 className="auth-title">{mode === 'login' ? 'שמחים לראות אתכם שוב' : 'הצטרפו לאורחי KRIMEAL'}</h1>

        <GoogleButton onCredential={onGoogle} onError={onGoogleError} />
        {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? <div className="auth-or">או</div> : null}

        <form
          className="auth-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(() =>
              mode === 'login' ? login(form.email, form.password) : register(form.name, form.email, form.password),
            );
          }}
        >
          {mode === 'register' ? (
            <label className="field">
              שם
              <input value={form.name} onChange={set('name')} required minLength={2} maxLength={60} autoComplete="name" />
            </label>
          ) : null}
          <label className="field">
            אימייל
            <input type="email" value={form.email} onChange={set('email')} required autoComplete="email" dir="ltr" />
          </label>
          <label className="field">
            סיסמה
            <input
              type="password"
              value={form.password}
              onChange={set('password')}
              required
              minLength={mode === 'register' ? 8 : undefined}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              dir="ltr"
            />
            {mode === 'register' ? <span className="muted hint">לפחות 8 תווים</span> : null}
          </label>
          {error ? (
            <p className="alert" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'רגע…' : mode === 'login' ? 'התחברות' : 'הרשמה'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
