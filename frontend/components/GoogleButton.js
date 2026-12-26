'use client';

import { useEffect, useRef } from 'react';

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const SCRIPT = 'https://accounts.google.com/gsi/client';

function loadScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    let el = document.querySelector(`script[src="${SCRIPT}"]`);
    if (!el) {
      el = document.createElement('script');
      el.src = SCRIPT;
      el.async = true;
      document.head.appendChild(el);
    }
    el.addEventListener('load', () => resolve());
    el.addEventListener('error', () => reject(new Error('לא הצלחנו לטעון את ההתחברות של גוגל')));
  });
}

// הכפתור הרשמי של גוגל. מחזיר ל-onCredential את ה-ID token
export default function GoogleButton({ onCredential, onError }) {
  const box = useRef(null);
  const handler = useRef(onCredential);
  handler.current = onCredential;

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !box.current) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (resp) => handler.current(resp.credential),
        });
        window.google.accounts.id.renderButton(box.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          locale: 'he',
          width: 300,
        });
      })
      .catch((err) => {
        console.error('[KRIMEAL]', err);
        onError?.(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [onError]);

  if (!CLIENT_ID) return null;
  return <div ref={box} className="google-btn" />;
}
