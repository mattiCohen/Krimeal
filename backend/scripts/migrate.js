// מריץ את schema.sql ו-seed.sql על מסד הנתונים שב-DATABASE_URL
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { pool } = require('../src/db');

async function run() {
  const dir = path.join(__dirname, '..', '..', 'database');
  for (const file of ['schema.sql', 'seed.sql']) {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    await pool.query(sql);
    console.log(`✔ ${file}`);
  }
  await pool.end();
}

run().catch(async (err) => {
  console.error(err);
  await pool.end();
  process.exit(1);
});
