// מריץ את קובצי ה-SQL שבתיקייה backend/migrations לפי הסדר, כל אחד פעם אחת בלבד
const fs = require('fs');
const path = require('path');
const { pool } = require('./db');
const { parsePrepMinutes } = require('./prepTime');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');

async function runMigrations() {
  const client = await pool.connect();
  try {
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name       TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);

    const done = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name));
    const files = fs.existsSync(MIGRATIONS_DIR)
      ? fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()
      : [];

    for (const file of files) {
      if (done.has(file)) continue;
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
        await client.query('COMMIT');
        console.log(`✔ migration ${file}`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${file} failed: ${err.message}`);
      }
    }

    // זמן ההכנה מחושב מהטקסט ("3/4 שעה" → 45). כשהחישוב משתפר, מעדכנים מנות קיימות
    const recipes = await client.query("SELECT id, prep_text, prep_minutes FROM recipes WHERE prep_text <> ''");
    for (const r of recipes.rows) {
      const minutes = parsePrepMinutes(r.prep_text);
      if (minutes !== r.prep_minutes) {
        await client.query('UPDATE recipes SET prep_minutes = $2 WHERE id = $1', [r.id, minutes]);
      }
    }
  } finally {
    client.release();
  }
}

module.exports = { runMigrations };
