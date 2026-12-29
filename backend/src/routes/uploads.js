const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
// כל משתמש מחובר יכול להעלות (גם אורחים, לתמונות "הכנתי את זה!" – מוצגות רק אחרי אישור)
const { requireUser } = require('../middleware/auth');

const router = express.Router();

// STORAGE=local: התמונות נשמרות בתיקייה בשרת (Docker במחשב הביתי)
// STORAGE=blob:  התמונות נשמרות ב-Vercel Blob (בענן). צריך את BLOB_READ_WRITE_TOKEN
const STORAGE = process.env.STORAGE || 'local';
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));

const ALLOWED = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  // קובץ שמע לצליל הטיימר (רק השפים)
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
};
const isAudio = (type) => type.startsWith('audio/');
const SAFE_NAME = /^recipe-\d+-[a-f0-9]{12}\.(jpg|png|webp|mp3|wav|ogg|m4a)$/;

function newName(ext) {
  return `recipe-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
}

// POST /api/uploads/presign  { contentType }
// מחזיר לאן להעלות את התמונה. בשני המצבים היא עולה דרך השרת שלנו
router.post('/presign', requireUser, (req, res) => {
  const contentType = String(req.body.contentType || '');
  const ext = ALLOWED[contentType];
  if (!ext) return res.status(400).json({ error: 'אפשר להעלות רק JPG, PNG או WEBP' });
  if (isAudio(contentType) && req.user.role !== 'admin') return res.status(403).json({ error: 'רק השפים מעלים קובצי שמע' });
  const name = newName(ext);
  return res.json({
    mode: 'local',
    uploadUrl: `/api/uploads/local/${name}`,
    publicUrl: `/uploads/${name}`,
  });
});

// PUT /api/uploads/local/:name – גוף הבקשה הוא קובץ התמונה עצמו
router.put(
  '/local/:name',
  requireUser,
  // בענן Vercel מגביל בקשה ל-4.5MB. התמונות מוקטנות בדפדפן לפני ההעלאה
  express.raw({ type: Object.keys(ALLOWED), limit: STORAGE === 'blob' ? '4mb' : '10mb' }),
  async (req, res, next) => {
    const { name } = req.params;
    const contentType = req.get('content-type');
    const ext = ALLOWED[contentType];
    if (!SAFE_NAME.test(name) || !ext || !name.endsWith(`.${ext}`)) {
      return res.status(400).json({ error: 'קובץ לא תקין' });
    }
    if (isAudio(contentType) && req.user.role !== 'admin') return res.status(403).json({ error: 'רק השפים מעלים קובצי שמע' });
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res.status(400).json({ error: 'הקובץ ריק' });
    }

    try {
      if (STORAGE === 'blob') {
        // נטען רק בענן
        const { put } = require('@vercel/blob');
        const blob = await put(`recipes/${name}`, req.body, {
          access: 'public',
          contentType,
          addRandomSuffix: false,
          cacheControlMaxAge: 60 * 60 * 24 * 365,
        });
        return res.status(201).json({ publicUrl: blob.url });
      }
      await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
      await fs.promises.writeFile(path.join(UPLOAD_DIR, name), req.body, { flag: 'wx' });
      return res.status(201).json({ publicUrl: `/uploads/${name}` });
    } catch (err) {
      return next(err);
    }
  },
);

module.exports = { router, UPLOAD_DIR, STORAGE };
