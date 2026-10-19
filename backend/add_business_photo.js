import { pool } from './src/config/db.js';

async function migrate() {
  try {
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS business_photo TEXT');
    await pool.query('ALTER TABLE employer_profiles ADD COLUMN IF NOT EXISTS business_photo TEXT');
    console.log('Migration completed: Added business_photo column to users and employer_profiles.');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await pool.end();
  }
}

migrate();
