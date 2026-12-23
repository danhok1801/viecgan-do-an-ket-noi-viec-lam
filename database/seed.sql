-- ====================================================================
-- DỰ ÁN: NỀN TẢNG KẾT NỐI VIỆC LÀM NGẮN HẠN (VIỆCGẦN)
-- TẬP TIN: database/seed.sql (Dữ liệu khởi tạo mẫu - Seed Data)
-- Mật khẩu mặc định cho tất cả tài khoản mẫu: 123456
-- Định danh ID số nguyên đơn giản: 1, 2, 3, 4, 5...
-- ====================================================================

-- 1. Tài khoản mẫu (users)
-- ID 1: Admin
INSERT INTO users (id, full_name, email, password_hash, raw_password, role, phone, age, avatar_url, id_card_front, id_card_back, is_verified, verification_status)
VALUES 
  (1, 'Quản trị viên Hệ thống', 'admin@viecgan.local', '$2b$10$Mqn6g8bUJXB8z7c.hNXNyOl6ywJs2PqX/6O/jkOLporuLHOxTMu1W', '123456', 'admin', '0901234567', 35, '', '', '', TRUE, 'approved')
ON CONFLICT (email, role) DO NOTHING;

-- ID 2: Nhà tuyển dụng 1 (Bếp Nhà Mộc)
INSERT INTO users (id, full_name, email, password_hash, raw_password, role, phone, age, avatar_url, id_card_front, id_card_back, is_verified, verification_status)
VALUES 
  (2, 'Bếp Nhà Mộc', 'employer@viecgan.local', '$2b$10$Mqn6g8bUJXB8z7c.hNXNyOl6ywJs2PqX/6O/jkOLporuLHOxTMu1W', '123456', 'employer', '0987654321', 32, '', '', '', TRUE, 'approved')
ON CONFLICT (email, role) DO NOTHING;

-- ID 3: Nhà tuyển dụng 2 (The Corner Coffee)
INSERT INTO users (id, full_name, email, password_hash, raw_password, role, phone, age, avatar_url, id_card_front, id_card_back, is_verified, verification_status)
VALUES 
  (3, 'The Corner Coffee', 'cornercoffee@viecgan.local', '$2b$10$Mqn6g8bUJXB8z7c.hNXNyOl6ywJs2PqX/6O/jkOLporuLHOxTMu1W', '123456', 'employer', '0912345678', 29, '', '', '', TRUE, 'approved')
ON CONFLICT (email, role) DO NOTHING;

-- ID 4: Người lao động 1 (Đã duyệt CCCD)
INSERT INTO users (id, full_name, email, password_hash, raw_password, role, phone, age, avatar_url, id_card_front, id_card_back, is_verified, verification_status)
VALUES 
  (4, 'Nguyễn Minh Anh', 'worker@viecgan.local', '$2b$10$Mqn6g8bUJXB8z7c.hNXNyOl6ywJs2PqX/6O/jkOLporuLHOxTMu1W', '123456', 'worker', '0933221100', 21, '', '', '', TRUE, 'approved')
ON CONFLICT (email, role) DO NOTHING;

-- ID 5: Người lao động 2 (Chờ duyệt CCCD kèm mẫu ảnh đại diện và CCCD 2 mặt)
INSERT INTO users (id, full_name, email, password_hash, raw_password, role, phone, age, avatar_url, id_card_front, id_card_back, is_verified, verification_status)
VALUES 
  (5, 'Trần Văn Hoàng', 'hoang.tran@viecgan.local', '$2b$10$Mqn6g8bUJXB8z7c.hNXNyOl6ywJs2PqX/6O/jkOLporuLHOxTMu1W', '123456', 'worker', '0944556677', 22, 
   'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
   'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
   'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80',
   FALSE, 'pending')
ON CONFLICT (email, role) DO NOTHING;

-- Đồng bộ sequence cho users
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1));

-- 2. Hồ sơ chi tiết (Profiles)
INSERT INTO employer_profiles (user_id, business_name, address, description, rating, total_reviews, total_jobs_posted)
VALUES 
  (2, 'Bếp Nhà Mộc', 'Số 18 Dịch Vọng Hậu, Cầu Giấy, Hà Nội', 'Nhà hàng ẩm thực gia đình truyền thống, luôn đề cao sự sạch sẽ và đúng giờ. Môi trường làm việc thân thiện.', 4.9, 12, 8),
  (3, 'The Corner Coffee', 'Số 45 Chùa Bộc, Đống Đa, Hà Nội', 'Chuỗi cà phê phong cách hiện đại cho sinh viên và dân văn phòng. Trả lương sòng phẳng sau mỗi ca làm.', 4.8, 19, 15)
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO worker_profiles (user_id, skills, experience, availability, address, rating, total_reviews, completed_jobs_count)
VALUES 
  (4, 'Phục vụ bàn, phụ bếp, đóng gói hàng, giao hàng', 'Đã làm 6 tháng ca tối tại quán ăn và cà phê. Nhanh nhẹn, cẩn thận.', 'Tối từ 17:00 các ngày trong tuần và cả ngày Thứ Bảy, Chủ Nhật', 'Ngõ 165 Cầu Giấy, Hà Nội', 4.9, 8, 14),
  (5, 'Bốc xếp kho, đóng hàng, phụ kho', 'Có sức khỏe tốt, từng làm phụ kho tại kho vận chuyển.', 'Cả ngày các buổi sáng và chiều', 'Đường Láng, Đống Đa, Hà Nội', 4.7, 3, 5)
ON CONFLICT (user_id) DO NOTHING;

-- 3. Tin tuyển dụng mẫu (jobs)
INSERT INTO jobs (id, employer_id, title, description, job_type, location, distance_km, pay, shift, slots, status, urgent)
VALUES 
  (1, 2, 'Phụ bếp ca tối', 'Sơ chế nguyên liệu tươi sống, hỗ trợ đầu bếp chính trong giờ cao điểm và dọn dẹp vệ sinh khu vực bếp cuối ca. Không yêu cầu kinh nghiệm, được hướng dẫn tận tình.', 'Nhà hàng', 'Cầu Giấy, Hà Nội', 2.1, 190000, '17:30 – 22:30', 2, 'open', TRUE),
  (2, 3, 'Phục vụ cuối tuần', 'Đón khách, order đồ uống tại bàn qua máy POS cầm tay, bưng bê đồ uống và giữ vệ sinh không gian quán sạch sẽ, thoáng mát.', 'F&B', 'Đống Đa, Hà Nội', 3.4, 220000, '08:00 – 14:00', 3, 'open', FALSE),
  (3, 2, 'Nhân viên bốc dỡ nguyên liệu', 'Hỗ trợ nhận xe hàng rau củ thực phẩm, kiểm đếm bao bì và sắp xếp vào kho lạnh của nhà hàng. Cần người có sức khỏe tốt.', 'Kho vận', 'Cầu Giấy, Hà Nội', 2.5, 250000, '06:00 – 09:30', 2, 'open', TRUE),
  (4, 3, 'Phụ tiệc sự kiện hội thảo', 'Set up bàn trà teabreak, hỗ trợ khách mời check-in và dọn dẹp khay cốc sau khi kết thúc buổi workshop.', 'Sự kiện', 'Ba Đình, Hà Nội', 4.8, 300000, '13:00 – 18:00', 4, 'open', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Đồng bộ sequence cho jobs
SELECT setval(pg_get_serial_sequence('jobs', 'id'), COALESCE((SELECT MAX(id) FROM jobs), 1));

-- 4. Đơn ứng tuyển mẫu (applications)
INSERT INTO applications (id, job_id, worker_id, status, note)
VALUES 
  (1, 1, 4, 'accepted', 'Em có mặt đúng 17:15 để chuẩn bị ca.')
ON CONFLICT (job_id, worker_id) DO NOTHING;

-- Đồng bộ sequence cho applications
SELECT setval(pg_get_serial_sequence('applications', 'id'), COALESCE((SELECT MAX(id) FROM applications), 1));

-- 5. Đánh giá mẫu (reviews)
INSERT INTO reviews (id, job_id, reviewer_id, reviewee_id, rating, comment)
VALUES 
  (1, 1, 4, 2, 5, 'Quán ăn sạch sẽ, anh chị chủ bếp chỉ bảo ân cần, ca làm xong thanh toán tiền ngay rất minh bạch.')
ON CONFLICT (job_id, reviewer_id, reviewee_id) DO NOTHING;

-- Đồng bộ sequence cho reviews
SELECT setval(pg_get_serial_sequence('reviews', 'id'), COALESCE((SELECT MAX(id) FROM reviews), 1));

-- 6. Thông báo mẫu (notifications)
INSERT INTO notifications (id, user_id, title, body)
VALUES 
  (1, 4, 'Đã được duyệt ca làm!', 'Bếp Nhà Mộc đã chấp nhận đơn ứng tuyển Phụ bếp ca tối của bạn. Hãy đến đúng giờ nhé.'),
  (2, 2, 'Có ứng viên mới', 'Nguyễn Minh Anh vừa ứng tuyển vị trí Phụ bếp ca tối.');

-- Đồng bộ sequence cho notifications
SELECT setval(pg_get_serial_sequence('notifications', 'id'), COALESCE((SELECT MAX(id) FROM notifications), 1));

-- 7. Danh mục loại việc mẫu (categories)
INSERT INTO categories (id, name) VALUES 
  (1, 'Nhà hàng'),
  (2, 'F&B'),
  (3, 'Kho vận'),
  (4, 'Sự kiện'),
  (5, 'Dịch vụ')
ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('categories', 'id'), COALESCE((SELECT MAX(id) FROM categories), 1));

-- 8. Danh mục khu vực hoạt động mẫu (locations)
INSERT INTO locations (id, name) VALUES 
  (1, 'Cầu Giấy'),
  (2, 'Đống Đa'),
  (3, 'Hai Bà Trưng'),
  (4, 'Ba Đình'),
  (5, 'Thanh Xuân'),
  (6, 'Nam Từ Liêm'),
  (7, 'Hoàn Kiếm')
ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('locations', 'id'), COALESCE((SELECT MAX(id) FROM locations), 1));
