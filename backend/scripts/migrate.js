// הרצה מקומית (בלי Docker): יוצר ומעדכן את מבנה המסד לפי הקבצים שבתיקייה migrations.
// השרת עושה את זה גם לבד בכל הפעלה.
require('dotenv').config();

const { pool } = require('../src/db');
const { runMigrations } = require('../src/migrate');

runMigrations()
  .then(() => pool.end())
  .catch(async (err) => {
    console.error(err.message);
    await pool.end();
    process.exit(1);
  });
