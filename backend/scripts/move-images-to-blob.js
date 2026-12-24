// מעביר תמונות שנשמרו ב-Docker (תיקיית uploads) ל-Vercel Blob,
// ומעדכן את הכתובות במסד הנתונים שבענן.
//
// שימוש (מתוך התיקייה backend):
//   set DATABASE_URL=...            (כתובת מסד הנתונים בענן)
//   set BLOB_READ_WRITE_TOKEN=...   (מ-Vercel › Storage › Blob)
//   node scripts/move-images-to-blob.js ..\uploads-export
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { put } = require('@vercel/blob');

const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

async function main() {
  const dir = process.argv[2];
  if (!dir || !fs.existsSync(dir)) throw new Error('צריך לתת נתיב לתיקיית התמונות');
  if (!process.env.DATABASE_URL || !process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error('חסרים DATABASE_URL או BLOB_READ_WRITE_TOKEN');
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  const files = fs.readdirSync(dir).filter((f) => TYPES[path.extname(f).toLowerCase()]);
  console.log(`נמצאו ${files.length} תמונות`);

  let moved = 0;
  for (const file of files) {
    const oldUrl = `/uploads/${file}`;
    const body = fs.readFileSync(path.join(dir, file));
    const blob = await put(`recipes/${file}`, body, {
      access: 'public',
      contentType: TYPES[path.extname(file).toLowerCase()],
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    const r1 = await pool.query('UPDATE recipes SET image_url = $2 WHERE image_url = $1', [oldUrl, blob.url]);
    const r2 = await pool.query('UPDATE areas SET image_url = $2 WHERE image_url = $1', [oldUrl, blob.url]);
    const r3 = await pool.query('UPDATE area_images SET image_url = $2 WHERE image_url = $1', [oldUrl, blob.url]);
    moved += 1;
    console.log(`✔ ${file} (${r1.rowCount + r2.rowCount + r3.rowCount} עדכונים)`);
  }
  const left = await pool.query(
    `SELECT (SELECT COUNT(*) FROM recipes WHERE image_url LIKE '/uploads/%')
          + (SELECT COUNT(*) FROM areas WHERE image_url LIKE '/uploads/%')
          + (SELECT COUNT(*) FROM area_images WHERE image_url LIKE '/uploads/%') AS n`,
  );
  console.log(`הועברו ${moved} תמונות. נשארו ${left.rows[0].n} כתובות ישנות במסד.`);
  await pool.end();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
