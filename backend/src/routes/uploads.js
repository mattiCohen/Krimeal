const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// STORAGE=local: התמונות נשמרות בתיקייה בשרת (מתאים ל-Docker במחשב הביתי)
// STORAGE=s3:    התמונות עולות ישירות ל-AWS S3
const STORAGE = process.env.STORAGE || 'local';
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));

const ALLOWED = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const SAFE_NAME = /^recipe-\d+-[a-f0-9]{12}\.(jpg|png|webp)$/;

function newName(ext) {
  return `recipe-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
}

// POST /api/uploads/presign  { contentType }
// מחזיר לאן להעלות את התמונה (uploadUrl) ואת הכתובת שנשמרת במתכון (publicUrl)
router.post('/presign', requireAdmin, async (req, res, next) => {
  const contentType = String(req.body.contentType || '');
  const ext = ALLOWED[contentType];
  if (!ext) return res.status(400).json({ error: 'אפשר להעלות רק JPG, PNG או WEBP' });

  const name = newName(ext);

  if (STORAGE === 'local') {
    return res.json({
      mode: 'local',
      uploadUrl: `/api/uploads/local/${name}`,
      publicUrl: `/uploads/${name}`,
    });
  }

  try {
    // נטען רק במצב S3
    const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
    const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
    const s3 = new S3Client({ region: process.env.AWS_REGION });
    const key = `recipes/${name}`;
    const uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, ContentType: contentType }),
      { expiresIn: 300 },
    );
    return res.json({ mode: 's3', uploadUrl, publicUrl: `${process.env.S3_PUBLIC_URL}/${key}` });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/uploads/local/:name  (מצב local בלבד) – גוף הבקשה הוא קובץ התמונה עצמו
router.put(
  '/local/:name',
  requireAdmin,
  express.raw({ type: Object.keys(ALLOWED), limit: '10mb' }),
  async (req, res, next) => {
    if (STORAGE !== 'local') return res.status(404).json({ error: 'Not found' });

    const { name } = req.params;
    const ext = ALLOWED[req.get('content-type')];
    if (!SAFE_NAME.test(name) || !ext || !name.endsWith(`.${ext}`)) {
      return res.status(400).json({ error: 'קובץ לא תקין' });
    }
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res.status(400).json({ error: 'הקובץ ריק' });
    }

    try {
      await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
      await fs.promises.writeFile(path.join(UPLOAD_DIR, name), req.body, { flag: 'wx' });
      return res.status(201).json({ publicUrl: `/uploads/${name}` });
    } catch (err) {
      return next(err);
    }
  },
);

module.exports = { router, UPLOAD_DIR, STORAGE };
