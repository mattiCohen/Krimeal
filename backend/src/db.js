const { Pool } = require('pg');

const useSsl = process.env.DATABASE_SSL === 'true';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // ב-AWS RDS החיבור מוצפן. לאבטחה מלאה אפשר לטעון את תעודת ה-CA של RDS במקום rejectUnauthorized:false
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  max: 10,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL error', err);
});

module.exports = { pool };
