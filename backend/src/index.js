require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { pool } = require('./db');
const { loadUser } = require('./middleware/auth');
const authRouter = require('./routes/auth');
const favoritesRouter = require('./routes/favorites');
const commentsRouter = require('./routes/comments');
const ratingsRouter = require('./routes/ratings');
const activityRouter = require('./routes/activity');
const usersRouter = require('./routes/users');
const collectionsRouter = require('./routes/collections');
const photosRouter = require('./routes/photos');
const notificationsRouter = require('./routes/notifications');
const settingsRouter = require('./routes/settings');
const ttsRouter = require('./routes/tts');
const { runMigrations } = require('./migrate');
const recipesRouter = require('./routes/recipes');
const areasRouter = require('./routes/areas');
const categoriesRouter = require('./routes/categories');
const { router: uploadsRouter, UPLOAD_DIR, STORAGE } = require('./routes/uploads');

const app = express();

// קודם מעדכנים את מבנה המסד. כל בקשה מחכה שהעדכון יסתיים (חשוב בענן, שם השרת עולה לפי דרישה)
const ready = runMigrations(pool);
ready.catch((err) => console.error('Migrations failed:', err.message));

const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim());

app.use(cors({ origin: allowedOrigins }));
app.use(async (_req, _res, next) => {
  try {
    await ready;
    next();
  } catch (err) {
    next(err);
  }
});
app.use(express.json({ limit: '200kb' }));
// מזהה את המשתמש המחובר (אם יש) לפי הטוקן
app.use(loadUser);

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

// הרשמה, התחברות (כולל גוגל) ופרטי המשתמש
app.use('/api/auth', authRouter);
app.use('/api/favorites', favoritesRouter);
// תגובות: /api/recipes/:id/comments ו-/api/comments/:id
app.use('/api', commentsRouter);
app.use('/api', ratingsRouter);
// תגובות ודירוגים חדשים, למסך הניהול
app.use('/api/activity', activityRouter);
app.use('/api/users', usersRouter);
app.use('/api/collections', collectionsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/tts', ttsRouter);
// "הכנתי את זה!": /api/recipes/:id/photos ו-/api/photos/:id
app.use('/api', photosRouter);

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

// ב-Vercel השרת רץ כפונקציה, ולכן מייצאים את האפליקציה. במחשב וב-Docker הוא מאזין לפורט רגיל
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 8080;
  ready
    .then(() => {
      app.listen(port, () => {
        console.log(`KRIMEAL API listening on port ${port}`);
      });
    })
    .catch(() => process.exit(1));
}

module.exports = app;
