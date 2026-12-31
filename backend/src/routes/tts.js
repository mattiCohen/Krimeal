const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const { pool } = require('../db');
const { recipeParts } = require('../speech/text');

const router = express.Router();

// קול נשי טבעי בעברית של Azure (חינם עד 500 אלף תווים בחודש).
// צריך AZURE_SPEECH_KEY ו-AZURE_SPEECH_REGION. בלעדיהם האתר מקריא בקול של הדפדפן
const VOICE = process.env.AZURE_SPEECH_VOICE || 'he-IL-HilaNeural';
const STORAGE = process.env.STORAGE || 'local';
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));
const FACTORS = [0.5, 1, 1.5, 2, 3];

const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// קצב רגוע ונעים, והפסקה קטנה בין שורה לשורה
function ssml(parts) {
  const body = parts.map((p) => xml(p)).join('<break time="450ms"/>');
  return `<speak version="1.0" xml:lang="he-IL"><voice name="${VOICE}"><prosody rate="-8%" pitch="+2%">${body}</prosody></voice></speak>`;
}

async function synthesize(parts) {
  const res = await fetch(`https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'krimeal',
    },
    body: ssml(parts),
  });
  if (!res.ok) throw new Error(`Azure TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return Buffer.from(await res.arrayBuffer());
}

async function store(hash, audio) {
  const name = `tts-${hash}.mp3`;
  if (STORAGE === 'blob') {
    // eslint-disable-next-line global-require
    const { put } = require('@vercel/blob');
    const blob = await put(`tts/${name}`, audio, {
      access: 'public',
      contentType: 'audio/mpeg',
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return blob.url;
  }
  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.promises.writeFile(path.join(UPLOAD_DIR, name), audio);
  return `/uploads/${name}`;
}

// POST /api/tts/recipes/:id  { part: 'all' | 'ingredients' | 'step:2', factor: 1 } → { url }
// הטקסט נבנה כאן מהמתכון עצמו (אי אפשר לשלוח טקסט חופשי), וכל הקראה נוצרת פעם אחת
router.post('/recipes/:id', async (req, res, next) => {
  try {
    if (!process.env.AZURE_SPEECH_KEY || !process.env.AZURE_SPEECH_REGION) {
      return res.status(503).json({ error: 'הקול הטבעי לא הוגדר' });
    }
    const id = Number(req.params.id);
    const part = String(req.body.part || 'all');
    const factor = FACTORS.includes(Number(req.body.factor)) ? Number(req.body.factor) : 1;
    if (!Number.isInteger(id) || id <= 0 || !/^(all|ingredients|step:\d{1,3})$/.test(part)) {
      return res.status(400).json({ error: 'בקשה לא תקינה' });
    }
    const { rows } = await pool.query(
      'SELECT title, description, ingredients, steps FROM recipes WHERE id = $1 AND is_published',
      [id],
    );
    if (!rows[0]) return res.status(404).json({ error: 'המנה לא נמצאה' });

    const parts = recipeParts(rows[0], part, factor);
    if (!parts.length) return res.status(404).json({ error: 'אין מה להקריא' });
    const hash = crypto.createHash('sha256').update(`${VOICE}|v1|${parts.join('\n')}`).digest('hex').slice(0, 32);

    const cached = await pool.query('SELECT url FROM tts_cache WHERE hash = $1', [hash]);
    if (cached.rows[0]) return res.json({ url: cached.rows[0].url });

    const url = await store(hash, await synthesize(parts));
    await pool.query(
      'INSERT INTO tts_cache (hash, url, chars) VALUES ($1, $2, $3) ON CONFLICT (hash) DO NOTHING',
      [hash, url, parts.join(' ').length],
    );
    return res.json({ url });
  } catch (err) {
    console.error('[tts]', err.message);
    return res.status(502).json({ error: 'ההקראה לא זמינה כרגע' });
  }
});

module.exports = router;
