import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Nạp file .env từ thư mục backend và root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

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

    ALTER TABLE user_reports ADD COLUMN IF NOT EXISTS target_contact VARCHAR(255);

    CREATE TABLE IF NOT EXISTS password_reset_otp (
      id SERIAL PRIMARY KEY,
      user_id INT,
      email VARCHAR(255) NOT NULL,
      otp_hash VARCHAR(255) NOT NULL,
      reset_token VARCHAR(255),
      attempts INT DEFAULT 0,
      is_used BOOLEAN DEFAULT FALSE,
      expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
      used_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      request_ip VARCHAR(64)
    );
    ALTER TABLE password_reset_otp ADD COLUMN IF NOT EXISTS user_id INT;
    ALTER TABLE password_reset_otp ADD COLUMN IF NOT EXISTS used_at TIMESTAMP WITH TIME ZONE;
    ALTER TABLE password_reset_otp ADD COLUMN IF NOT EXISTS request_ip VARCHAR(64);
    CREATE INDEX IF NOT EXISTS idx_password_reset_email ON password_reset_otp(email);
    CREATE INDEX IF NOT EXISTS idx_password_reset_token ON password_reset_otp(reset_token);

    -- Tự động dọn dẹp các mã OTP cũ đã hết hạn quá 1 ngày
    DELETE FROM password_reset_otp WHERE expires_at < NOW() - INTERVAL '1 day';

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

    UPDATE reputation_rules SET name = CASE
      WHEN code = 'BR-REP-01' THEN 'Hoàn thành ca làm việc'
      WHEN code = 'BR-REP-02' AND tier = '5' THEN 'Được đánh giá 5 sao'
      WHEN code = 'BR-REP-02' AND tier = '4' THEN 'Được đánh giá 4 sao'
      WHEN code = 'BR-REP-02' AND tier = '3' THEN 'Được đánh giá 3 sao'
      WHEN code = 'BR-REP-02' AND tier = '2' THEN 'Bị đánh giá 2 sao'
      WHEN code = 'BR-REP-02' AND tier = '1' THEN 'Bị đánh giá 1 sao'
      WHEN code = 'BR-REP-03' AND tier = 'gte24h' THEN 'Hủy ca sau khi nhận (trước ≥ 24h)'
      WHEN code = 'BR-REP-03' AND tier = '4to24h' THEN 'Hủy ca sau khi nhận (trước 4-24h)'
      WHEN code = 'BR-REP-03' AND tier = 'lt4h' THEN 'Hủy ca sau khi nhận (dưới 4h)'
      WHEN code = 'BR-REP-03' AND tier = 'exempt' THEN 'Hủy do NTD đổi thông tin / Admin khóa (miễn phạt)'
      WHEN code = 'BR-REP-04' AND tier = 'first' THEN 'Bùng ca không đến làm (lần đầu trong 30 ngày)'
      WHEN code = 'BR-REP-04' AND tier = 'repeat' THEN 'Bùng ca tái diễn trong 30 ngày'
      WHEN code = 'BR-REP-05' THEN 'Đến đúng giờ (Check-in)'
      WHEN code = 'BR-REP-06' AND tier = 'minor' THEN 'Vi phạm nhẹ được Admin xác nhận'
      WHEN code = 'BR-REP-06' AND tier = 'major' THEN 'Vi phạm nặng được Admin xác nhận'
      WHEN code = 'BR-REP-06' AND tier = 'severe' THEN 'Giả mạo giấy tờ được Admin xác nhận'
      WHEN code = 'BR-REP-07' THEN 'Xác nhận hoàn thành ca đúng hạn'
      WHEN code = 'BR-REP-08' AND tier = 'on_time' THEN 'Trả tiền công đúng hạn'
      WHEN code = 'BR-REP-08' AND tier = 'after72h' THEN 'Trả công, quá 72h không có khiếu nại'
      WHEN code = 'BR-REP-09' AND tier = 'gte24h' THEN 'Hủy ca đã nhận người (trước ≥ 24h)'
      WHEN code = 'BR-REP-09' AND tier = '4to24h' THEN 'Hủy ca đã nhận người (trước 4-24h)'
      WHEN code = 'BR-REP-09' AND tier = 'lt4h' THEN 'Hủy ca đã nhận người (dưới 4h)'
      WHEN code = 'BR-REP-10' AND tier = 'late' THEN 'Chậm trả công quá 24h (Admin xác nhận)'
      WHEN code = 'BR-REP-10' AND tier = 'unpaid' THEN 'Không trả hoặc thiếu tiền công (Admin xác nhận)'
      WHEN code = 'BR-REP-11' AND tier = 'illegal_fee' THEN 'Thu phí đặt cọc trái quy định (Admin xác nhận)'
      WHEN code = 'BR-REP-11' AND tier = 'misleading' THEN 'Đăng tin tuyển sai sự thật (Admin xác nhận)'
      WHEN code = 'BR-REP-12' THEN 'Báo vắng mặt sai sự thật'
      WHEN code = 'BR-REP-13' THEN 'Quên xác nhận hoàn thành quá 48h'
      WHEN code = 'BR-REP-14' THEN 'Phục hồi điểm sau 30 ngày hoạt động tốt'
      WHEN code = 'BR-REP-16' THEN 'Điểm khởi đầu sau khi duyệt CCCD'
      WHEN code = 'BR-REP-17' THEN 'Gỡ phạt / Hoàn điểm kháng nghị'
      ELSE name
    END
    WHERE name LIKE '%?%';
  `);
  console.log('🗺️ Cơ sở dữ liệu đã sẵn sàng cho định vị bản đồ và tọa độ việc làm.');
}

async function bootstrap() {
  try {
    // Kiểm tra kết nối Database trước khi lắng nghe port
    await pool.query('SELECT 1');
    console.log('✅ Đã kết nối thành công tới cơ sở dữ liệu PostgreSQL.');

    await initDatabase();

    // Khởi động dịch vụ tự động hóa uy tín (Cron)
    const { startCronService } = await import('./services/cronService.js');
    startCronService();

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

