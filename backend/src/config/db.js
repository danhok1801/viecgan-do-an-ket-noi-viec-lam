import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://viecgan:viecgan@127.0.0.1:5432/viecgan'
});

pool.on('error', (err) => {
  console.error('Lỗi kết nối cơ sở dữ liệu PostgreSQL:', err);
});
