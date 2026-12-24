require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { pool } = require('./db');
const { requireAdmin } = require('./middleware/auth');
const { runMigrations } = require('./migrate');
const recipesRouter = require('./routes/recipes');
const areasRouter = require('./routes/areas');
const categoriesRouter = require('./routes/categories');
const { router: uploadsRouter, UPLOAD_DIR, STORAGE } = require('./routes/uploads');

const app = express();

const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim());

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '200kb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

// בדיקת סיסמת הניהול בכניסה למסך הניהול
app.get('/api/auth/check', requireAdmin, (_req, res) => res.json({ ok: true }));

app.use('/api/recipes', recipesRouter);
app.use('/api/areas', areasRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/uploads', uploadsRouter);

// תמונות שנשמרו במצב local
if (STORAGE === 'local') {
  app.use(
    '/uploads',
    express.static(UPLOAD_DIR, {
      maxAge: '30d',
      immutable: true,
      setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
    }),
  );
}

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'הקובץ גדול מדי' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ error: 'החדר שנבחר לא קיים' });
  }
  if (err.code === '23505') {
    return res.status(409).json({ error: 'השם הזה כבר קיים' });
  }
  console.error(err);
  return res.status(500).json({ error: 'שגיאת שרת' });
});

const port = Number(process.env.PORT) || 8080;

// קודם מעדכנים את מבנה המסד, ורק אחר כך מתחילים לקבל בקשות
runMigrations(pool)
  .then(() => {
    app.listen(port, () => {
      console.log(`KRIMEAL API listening on port ${port}`);
    });
  })
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
