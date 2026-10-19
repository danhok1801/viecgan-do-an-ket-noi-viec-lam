import { pool } from './src/config/db.js';

async function check() {
  try {
    const u = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='users'");
    const ep = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='employer_profiles'");
    console.log('users columns:', u.rows);
    console.log('employer_profiles columns:', ep.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

check();
