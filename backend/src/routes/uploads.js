const crypto = require('crypto');
const express = require('express');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const s3 = new S3Client({ region: process.env.AWS_REGION });

const ALLOWED = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// POST /api/uploads/presign  { contentType }
// מחזיר כתובת חתומה להעלאת תמונה ישירות ל-S3, ואת הכתובת הציבורית שלה
router.post('/presign', requireAdmin, async (req, res, next) => {
  const contentType = String(req.body.contentType || '');
  const ext = ALLOWED[contentType];
  if (!ext) return res.status(400).json({ error: 'אפשר להעלות רק JPG, PNG או WEBP' });

  const key = `recipes/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  try {
    const uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, ContentType: contentType }),
      { expiresIn: 300 },
    );
    res.json({ uploadUrl, publicUrl: `${process.env.S3_PUBLIC_URL}/${key}` });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
