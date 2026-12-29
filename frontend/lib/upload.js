import { API_URL } from './api';
import { shrinkPhoto } from './enhance';

// העלאת תמונה לשרת (לכל משתמש מחובר). מחזיר את הכתובת של התמונה
export async function uploadPhoto(original, token) {
  let file = original;
  try {
    file = await shrinkPhoto(original);
  } catch (err) {
    console.error('[KRIMEAL] הקטנת התמונה נכשלה, מעלים את המקור', err);
  }
  const headers = { Authorization: `Bearer ${token}` };
  const presign = await fetch(`${API_URL}/api/uploads/presign`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ contentType: file.type }),
  });
  const info = await presign.json().catch(() => ({}));
  if (!presign.ok) throw new Error(info.error || 'העלאת התמונה נכשלה');
  const put = await fetch(`${API_URL}${info.uploadUrl}`, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': file.type },
    body: file,
  });
  if (!put.ok) throw new Error(put.status === 413 ? 'התמונה גדולה מדי' : 'העלאת התמונה נכשלה');
  const saved = await put.json().catch(() => null);
  return saved?.publicUrl || info.publicUrl;
}
