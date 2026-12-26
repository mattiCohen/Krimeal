// אימות התחברות עם גוגל: הדפדפן מקבל מגוגל ID token, והשרת בודק אותו מול גוגל.
const TOKENINFO = 'https://oauth2.googleapis.com/tokeninfo?id_token=';

async function verifyGoogleCredential(credential) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw Object.assign(new Error('התחברות עם גוגל לא הוגדרה'), { status: 503 });
  if (typeof credential !== 'string' || credential.length > 4096) return null;

  const res = await fetch(TOKENINFO + encodeURIComponent(credential));
  if (!res.ok) return null;
  const info = await res.json();

  const issuerOk = info.iss === 'accounts.google.com' || info.iss === 'https://accounts.google.com';
  const verified = info.email_verified === true || info.email_verified === 'true';
  if (info.aud !== clientId || !issuerOk || !verified || !info.email || !info.sub) return null;
  if (Number(info.exp) * 1000 < Date.now()) return null;

  return { googleId: info.sub, email: info.email.toLowerCase(), name: info.name || info.email.split('@')[0] };
}

module.exports = { verifyGoogleCredential };
