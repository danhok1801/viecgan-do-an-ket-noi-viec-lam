-- ====================================================================
-- DỰ ÁN: NỀN TẢNG KẾT NỐI VIỆC LÀM NGẮN HẠN (VIỆCGẦN)
-- TẬP TIN: database/schema.sql (Data Definition Language)
-- HỆ QUẢN TRỊ CSDL: PostgreSQL (Kiểu ID số nguyên tự tăng: 1, 2, 3...)
-- ====================================================================

-- 1. Bảng người dùng trung tâm (users)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  raw_password TEXT DEFAULT '123456',
  role VARCHAR(20) NOT NULL CHECK (role IN ('worker', 'employer', 'admin')),
  phone VARCHAR(30) DEFAULT '',
  age INTEGER DEFAULT 20 CHECK (age >= 16 AND age <= 80),
  avatar_url TEXT DEFAULT '',
  id_card_front TEXT DEFAULT '',
  id_card_back TEXT DEFAULT '',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status VARCHAR(24) NOT NULL DEFAULT 'not_submitted' 
    CHECK (verification_status IN ('not_submitted', 'pending', 'approved', 'rejected')),
  verification_note TEXT DEFAULT '',
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  lock_reason TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Hồ sơ người lao động (worker_profiles)
CREATE TABLE IF NOT EXISTS worker_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  skills TEXT DEFAULT '',
  experience TEXT DEFAULT '',
  availability VARCHAR(255) DEFAULT '',
  address VARCHAR(300) DEFAULT '',
  rating NUMERIC(2,1) NOT NULL DEFAULT 5.0 CHECK (rating >= 0 AND rating <= 5.0),
  total_reviews INTEGER NOT NULL DEFAULT 0 CHECK (total_reviews >= 0),
  completed_jobs_count INTEGER NOT NULL DEFAULT 0 CHECK (completed_jobs_count >= 0)
);

-- 3. Hồ sơ nhà tuyển dụng / cơ sở kinh doanh (employer_profiles)
CREATE TABLE IF NOT EXISTS employer_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  business_name VARCHAR(160) NOT NULL,
  address VARCHAR(300) DEFAULT '',
  description TEXT DEFAULT '',
  rating NUMERIC(2,1) NOT NULL DEFAULT 5.0 CHECK (rating >= 0 AND rating <= 5.0),
  total_reviews INTEGER NOT NULL DEFAULT 0 CHECK (total_reviews >= 0),
  total_jobs_posted INTEGER NOT NULL DEFAULT 0 CHECK (total_jobs_posted >= 0)
);

-- 4. Bảng tin tuyển dụng việc làm ngắn hạn (jobs)
CREATE TABLE IF NOT EXISTS jobs (
  id SERIAL PRIMARY KEY,
  employer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  job_type VARCHAR(80) NOT NULL,
  location VARCHAR(180) NOT NULL,
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  map_url TEXT DEFAULT '',
  distance_km NUMERIC(5,1) DEFAULT 0 CHECK (distance_km >= 0),
  pay INTEGER NOT NULL CHECK (pay > 0),
  shift VARCHAR(100) NOT NULL,
  slots INTEGER NOT NULL DEFAULT 1 CHECK (slots > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'open' 
    CHECK (status IN ('draft', 'open', 'filled', 'completed', 'cancelled')),
  urgent BOOLEAN NOT NULL DEFAULT FALSE,
  hidden_reason TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Bảng đơn ứng tuyển công việc (applications)
CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  worker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' 
    CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled', 'completed', 'no_show')),
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(job_id, worker_id)
);

-- 6. Bảng đánh giá 2 chiều (reviews)
CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  reviewer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reviewee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(job_id, reviewer_id, reviewee_id)
);

-- 7. Bảng thông báo (notifications)
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Bảng khiếu nại & báo cáo sự cố (user_reports)
CREATE TABLE IF NOT EXISTS user_reports (
  id SERIAL PRIMARY KEY,
  reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  job_id INTEGER REFERENCES jobs(id) ON DELETE SET NULL,
  category VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open' 
    CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  admin_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Danh mục loại hình công việc (categories)
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Danh mục khu vực hoạt động (locations)
CREATE TABLE IF NOT EXISTS locations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Bảng tin nhắn trò chuyện hỗ trợ giữa Người dùng và Admin (support_messages)
CREATE TABLE IF NOT EXISTS support_messages (
  id SERIAL PRIMARY KEY,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- CHỈ MỤC TỐI ƯU HIỆU NĂNG TRUY VẤN (INDEXES)
-- ====================================================================
CREATE INDEX IF NOT EXISTS idx_jobs_status_created ON jobs(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_location ON jobs(location);
CREATE INDEX IF NOT EXISTS idx_jobs_type ON jobs(job_type);
CREATE INDEX IF NOT EXISTS idx_jobs_pay ON jobs(pay);
CREATE INDEX IF NOT EXISTS idx_jobs_employer ON jobs(employer_id);

CREATE INDEX IF NOT EXISTS idx_applications_worker ON applications(worker_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_job ON applications(job_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews(reviewee_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_status ON user_reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_messages_sender ON support_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_support_messages_receiver ON support_messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_support_messages_created ON support_messages(created_at ASC);
