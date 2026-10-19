import app from './app.js';
import { pool } from './config/db.js';

const PORT = process.env.PORT || 4000;

async function initDatabase() {
  await pool.query(`
    ALTER TABLE jobs ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 7);
    ALTER TABLE jobs ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 7);
    ALTER TABLE jobs ADD COLUMN IF NOT EXISTS map_url TEXT;

    ALTER TABLE worker_profiles ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 7);
    ALTER TABLE worker_profiles ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 7);
    ALTER TABLE employer_profiles ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 7);
    ALTER TABLE employer_profiles ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 7);

    ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_key;
    DROP INDEX IF EXISTS users_phone_unique_idx;
    CREATE UNIQUE INDEX IF NOT EXISTS users_email_role_unique_idx ON users(email, role);
    CREATE UNIQUE INDEX IF NOT EXISTS users_phone_role_unique_idx ON users(phone, role) WHERE phone IS NOT NULL AND phone != '';

    UPDATE jobs SET 
      latitude = CASE 
        WHEN location ILIKE '%cầu giấy%' THEN 21.0315
        WHEN location ILIKE '%đống đa%' THEN 21.0180
        WHEN location ILIKE '%ba đình%' THEN 21.0340
        WHEN location ILIKE '%thanh xuân%' OR location ILIKE '%triều khúc%' THEN 20.985651
        ELSE 21.0285
      END,
      longitude = CASE 
        WHEN location ILIKE '%cầu giấy%' THEN 105.7989
        WHEN location ILIKE '%đống đa%' THEN 105.8280
        WHEN location ILIKE '%ba đình%' THEN 105.8340
        WHEN location ILIKE '%thanh xuân%' OR location ILIKE '%triều khúc%' THEN 105.797204
        ELSE 105.8542
      END
    WHERE latitude IS NULL;

    UPDATE jobs SET 
      map_url = 'https://www.google.com/maps/search/?api=1&query=' || latitude || ',' || longitude
    WHERE map_url IS NULL AND latitude IS NOT NULL;
  `);
  console.log('🗺️ Cơ sở dữ liệu đã sẵn sàng cho định vị bản đồ và tọa độ việc làm.');
}

async function bootstrap() {
  try {
    // Kiểm tra kết nối Database trước khi lắng nghe port
    await pool.query('SELECT 1');
    console.log('✅ Đã kết nối thành công tới cơ sở dữ liệu PostgreSQL.');

    await initDatabase();

    app.listen(PORT, () => {
      console.log(`🚀 ViệcGần API Server đang lắng nghe tại: http://localhost:${PORT}`);
      console.log(`📡 Health Check Endpoint: http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error('❌ Không thể khởi động máy chủ do lỗi kết nối cơ sở dữ liệu:', err);
    process.exit(1);
  }
}

bootstrap();

