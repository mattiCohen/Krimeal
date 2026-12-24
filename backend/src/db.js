const { Pool } = require('pg');

const useSsl = process.env.DATABASE_SSL === 'true';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // בענן (Neon) החיבור מוצפן
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  // בענן כל פונקציה פותחת מעט חיבורים
  max: process.env.VERCEL ? 3 : 10,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL error', err);
});

module.exports = { pool };
