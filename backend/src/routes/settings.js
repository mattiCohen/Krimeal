const express = require('express');
const { pool } = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// צלילים מובנים (מנוגנים בדפדפן), או כתובת של קובץ שמע שהעליתם
const BUILT_IN = ['bells', 'marimba', 'chime', 'melody'];
const AUDIO_URL = /^(https?:\/\/\S+|\/uploads\/[\w.-]+)\.(mp3|wav|ogg|m4a)$/i;

// GET /api/settings → { timer_sound }
router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT value FROM settings WHERE key = 'timer_sound'");
    res.json({ timer_sound: rows[0]?.value || 'bells' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/settings  { timer_sound }  (שפים)
router.put('/', requireAdmin, async (req, res, next) => {
  try {
    const sound = String(req.body.timer_sound || '').trim();
    if (!BUILT_IN.includes(sound) && !AUDIO_URL.test(sound)) return res.status(400).json({ error: 'הצליל לא תקין' });
    await pool.query(
      `INSERT INTO settings (key, value) VALUES ('timer_sound', $1)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [sound],
    );
    return res.json({ timer_sound: sound });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
