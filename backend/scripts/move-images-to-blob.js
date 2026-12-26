// מעביר תמונות שנשמרו ב-Docker (תיקיית uploads) ל-Vercel Blob,
// ומעדכן את הכתובות במסד הנתונים שבענן.
//
// שימוש (מתוך התיקייה backend):
//   set "DATABASE_URL=..."            (כתובת מסד הנתונים בענן)
//   set "BLOB_READ_WRITE_TOKEN=..."   (מ-Vercel › Storage › Blob)
//   node scripts/move-images-to-blob.js ..\uploads-export
//
// סדר העבודה:
// 1. קורא מהמסד אילו תמונות באמת בשימוש (תמונות ישנות שלא בשימוש מדולגות).
// 2. מעלה רק אותן ל-Blob. בזמן ההעלאה אין חיבור פתוח למסד, כדי שלא ייסגר באמצע.
// 3. פותח חיבור חדש ומעדכן את כל הכתובות בבת אחת.
// אפשר להריץ שוב בבטחה: מה שכבר עודכן לא ייגע שוב.
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { put } = require('@vercel/blob');

const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const TABLES = ['recipes', 'areas', 'area_images'];
const OLD = /\/uploads\/([\w.-]+)$/;

async function withDb(fn) {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 20000,
  });
  client.on('error', (err) => console.error('חיבור המסד נסגר:', err.message));
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end().catch(() => {});
  }
}

async function oldUrls() {
  return withDb(async (db) => {
    const rows = [];
    for (const t of TABLES) {
      const r = await db.query(`SELECT image_url FROM ${t} WHERE image_url LIKE '%/uploads/%'`);
      rows.push(...r.rows.map((x) => x.image_url));
    }
    return rows;
  });
}

async function uploadWithRetry(file, body) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await put(`recipes/${file}`, body, {
        access: 'public',
        contentType: TYPES[path.extname(file).toLowerCase()],
        addRandomSuffix: false,
        allowOverwrite: true,
      });
    } catch (err) {
      console.error(`  ניסיון ${attempt} נכשל: ${err.message}`);
      if (attempt === 3) throw err;
    }
  }
}

async function main() {
  const dir = process.argv[2];
  if (!dir || !fs.existsSync(dir)) throw new Error('צריך לתת נתיב לתיקיית התמונות');
  if (!process.env.DATABASE_URL || !process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error('חסרים DATABASE_URL או BLOB_READ_WRITE_TOKEN');
  }

  // 1. אילו תמונות בשימוש
  const urls = await oldUrls();
  const needed = [...new Set(urls.map((u) => (u.match(OLD) || [])[1]).filter(Boolean))];
  console.log(`במסד יש ${urls.length} כתובות ישנות, ${needed.length} תמונות שונות.`);
  if (urls.length) console.log(`דוגמה לכתובת במסד: ${urls[0]}`);

  const onDisk = new Set(fs.readdirSync(dir));
  const missing = needed.filter((f) => !onDisk.has(f));
  if (missing.length) console.log(`חסרות בתיקייה ${missing.length} תמונות: ${missing.join(', ')}`);
  const todo = needed.filter((f) => onDisk.has(f) && TYPES[path.extname(f).toLowerCase()]);

  // 2. העלאה ל-Blob, בלי חיבור פתוח למסד
  const map = {};
  for (const [i, file] of todo.entries()) {
    const blob = await uploadWithRetry(file, fs.readFileSync(path.join(dir, file)));
    map[file] = blob.url;
    console.log(`✔ ${i + 1}/${todo.length} ${file}`);
  }

  // 3. עדכון המסד בחיבור חדש
  const left = await withDb(async (db) => {
    let updated = 0;
    for (const [file, url] of Object.entries(map)) {
      for (const t of TABLES) {
        const r = await db.query(
          `UPDATE ${t} SET image_url = $2 WHERE image_url LIKE '%/uploads/' || $1`,
          [file, url],
        );
        updated += r.rowCount;
      }
    }
    console.log(`עודכנו ${updated} שורות במסד.`);
    let n = 0;
    for (const t of TABLES) {
      const r = await db.query(`SELECT COUNT(*)::int AS n FROM ${t} WHERE image_url LIKE '%/uploads/%'`);
      n += r.rows[0].n;
    }
    return n;
  });
  console.log(`סיום. נשארו ${left} כתובות ישנות במסד.`);
}

main().catch((err) => {
  console.error('שגיאה:', err.message);
  process.exit(1);
});
