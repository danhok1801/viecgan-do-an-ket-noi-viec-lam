-- ====================================================================
-- DỰ ÁN: VIỆCGẦN - HỆ THỐNG ĐIỂM UY TÍN
-- TẬP TIN: database/02_seed_reputation.sql  (dữ liệu demo cho điểm uy tín)
-- CHẠY SAU: schema.sql -> seed.sql (đã sửa 1 dòng, xem ghi chú) -> 01_migration_reputation.sql
-- Mật khẩu mọi tài khoản demo: 123456
--
-- KỊCH BẢN DEMO (thời gian tính tương đối so với lúc chạy file, giờ Việt Nam):
--   worker@viecgan.local        (id 4) Nguyễn Minh Anh : GIỎI, 83,0 - có 1 vết hủy muộn
--   employer@viecgan.local      (id 2) Bếp Nhà Mộc     : GIỎI, 95,5 - nhà tuyển dụng gương mẫu
--   cornercoffee@viecgan.local  (id 3) The Corner Coffee: KHÁ,  63,5 - chậm trả công, hủy muộn
--   bao.le@viecgan.local        (id 6) Lê Quốc Bảo     : YẾU,   22,5 - bùng ca 2 lần, đang bị khóa ứng tuyển
--   hoang.tran@viecgan.local    (id 5) Trần Văn Hoàng  : CHƯA CÓ ĐIỂM (đang chờ duyệt CCCD)
--   admin@viecgan.local         (id 1) có sẵn 1 khiếu nại tranh chấp vắng mặt để phán quyết
-- Điểm được ghi bằng hàm reputation_apply() nên tuân thủ đúng quy tắc (trần cộng, kẹp 0-100).
-- ====================================================================
BEGIN;

-- CHỐT AN TOÀN: file này dùng id cố định, chỉ dành cho CSDL demo vừa nạp seed.sql.
-- Nếu CSDL đã có dữ liệu thật thì dừng, không ghi đè. (Chạy lại trên chính CSDL demo vẫn được.)
DO $guard$
BEGIN
  IF (SELECT count(*) FROM users) > 10 OR (SELECT count(*) FROM jobs) > 15
     OR (SELECT count(*) FROM applications) > 12 OR (SELECT count(*) FROM reviews) > 11
     OR (SELECT count(*) FROM user_reports) > 3 THEN
    RAISE EXCEPTION 'CSDL đã có dữ liệu thật, không chạy seed demo điểm uy tín để tránh ghi đè/lẫn dữ liệu.';
  END IF;
END $guard$;


CREATE OR REPLACE FUNCTION viecgan_vn_ts(p_days INTEGER, p_time TIME) RETURNS TIMESTAMPTZ
LANGUAGE sql STABLE AS $$
  SELECT ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + p_days + p_time) AT TIME ZONE 'Asia/Ho_Chi_Minh'
$$;

-- --------------------------------------------------------------------
-- 1. Thêm 1 worker demo (id 6) để minh họa mức Yếu
-- --------------------------------------------------------------------
INSERT INTO users (id, full_name, email, password_hash, role, phone, age, avatar_url, id_card_front, id_card_back, is_verified, verification_status)
VALUES (6, 'Lê Quốc Bảo', 'bao.le@viecgan.local',
        '$2b$10$Mqn6g8bUJXB8z7c.hNXNyOl6ywJs2PqX/6O/jkOLporuLHOxTMu1W', 'worker', '0966778899', 23, '', '', '', TRUE, 'approved')
ON CONFLICT (email, role) DO NOTHING;
SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT MAX(id) FROM users));

INSERT INTO worker_profiles (user_id, skills, experience, availability, address, rating, total_reviews, completed_jobs_count)
VALUES (6, 'Phục vụ bàn, bốc xếp, phụ tiệc', 'Làm thời vụ 1 năm tại các quán ăn và sự kiện.', 'Các buổi tối và cuối tuần', 'Thanh Xuân, Hà Nội', 4.0, 1, 1)
ON CONFLICT (user_id) DO NOTHING;

-- Tài khoản tạo từ lâu để lịch sử điểm hợp lý
UPDATE users SET created_at = now() - INTERVAL '60 days' WHERE id IN (2, 3, 4);
UPDATE users SET created_at = now() - INTERVAL '50 days' WHERE id = 6;

-- --------------------------------------------------------------------
-- 2. Tin demo hiện có (id 1-4): đặt giờ ca ở tương lai gần để demo hủy ca / báo cáo
-- --------------------------------------------------------------------
UPDATE jobs SET shift_start_at = now() + INTERVAL '6 hours',  shift_end_at = now() + INTERVAL '11 hours',
       shift = to_char((now() + INTERVAL '6 hours')  AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') || ' – ' ||
               to_char((now() + INTERVAL '11 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI')
 WHERE id = 1;   -- đơn #1 (Minh Anh) đang 'accepted': còn 6 giờ -> hủy sẽ bị -5 (BR-REP-03, mức 4-24h)
UPDATE jobs SET shift_start_at = viecgan_vn_ts(1, '08:00'), shift_end_at = viecgan_vn_ts(1, '14:00') WHERE id = 2;
UPDATE jobs SET shift_start_at = viecgan_vn_ts(1, '06:00'), shift_end_at = viecgan_vn_ts(1, '09:30') WHERE id = 3;
UPDATE jobs SET shift_start_at = viecgan_vn_ts(2, '13:00'), shift_end_at = viecgan_vn_ts(2, '18:00') WHERE id = 4;

-- --------------------------------------------------------------------
-- 3. Lịch sử ca làm (jobs 5-15)
-- --------------------------------------------------------------------
INSERT INTO jobs (id, employer_id, title, description, job_type, location, distance_km, pay, shift, slots, status, urgent, created_at, shift_start_at, shift_end_at)
VALUES
  (5,  2, 'Phụ bếp ca tối',              'Sơ chế nguyên liệu, hỗ trợ bếp chính giờ cao điểm và dọn bếp cuối ca.', 'Nhà hàng', 'Cầu Giấy, Hà Nội', 2.1, 190000, '17:30 – 22:30', 1, 'completed', FALSE, viecgan_vn_ts(-43,'09:00'), viecgan_vn_ts(-40,'17:30'), viecgan_vn_ts(-40,'22:30')),
  (6,  3, 'Phục vụ cuối tuần',           'Đón khách, order đồ uống, giữ vệ sinh không gian quán.',                 'F&B',      'Đống Đa, Hà Nội',  3.4, 220000, '08:00 – 14:00', 1, 'completed', FALSE, viecgan_vn_ts(-33,'09:00'), viecgan_vn_ts(-30,'08:00'), viecgan_vn_ts(-30,'14:00')),
  (7,  2, 'Phụ bếp ca tối',              'Sơ chế nguyên liệu, hỗ trợ bếp chính giờ cao điểm và dọn bếp cuối ca.', 'Nhà hàng', 'Cầu Giấy, Hà Nội', 2.1, 190000, '17:30 – 22:30', 1, 'completed', FALSE, viecgan_vn_ts(-23,'09:00'), viecgan_vn_ts(-20,'17:30'), viecgan_vn_ts(-20,'22:30')),
  (8,  3, 'Phụ tiệc sự kiện hội thảo',   'Set up bàn trà, hỗ trợ check-in và dọn dẹp sau workshop.',               'Sự kiện',  'Ba Đình, Hà Nội',  4.8, 300000, '13:00 – 18:00', 1, 'cancelled', FALSE, viecgan_vn_ts(-13,'09:00'), viecgan_vn_ts(-10,'13:00'), viecgan_vn_ts(-10,'18:00')),
  (9,  2, 'Phụ bếp ca tối',              'Sơ chế nguyên liệu, hỗ trợ bếp chính giờ cao điểm và dọn bếp cuối ca.', 'Nhà hàng', 'Cầu Giấy, Hà Nội', 2.1, 190000, '17:30 – 22:30', 1, 'completed', FALSE, viecgan_vn_ts(-48,'09:00'), viecgan_vn_ts(-45,'17:30'), viecgan_vn_ts(-45,'22:30')),
  (10, 2, 'Nhân viên bốc dỡ nguyên liệu','Nhận xe hàng rau củ, kiểm đếm và sắp xếp vào kho lạnh.',                'Kho vận',  'Cầu Giấy, Hà Nội', 2.5, 250000, '06:00 – 09:30', 1, 'cancelled', FALSE, viecgan_vn_ts(-38,'09:00'), viecgan_vn_ts(-35,'06:00'), viecgan_vn_ts(-35,'09:30')),
  (11, 3, 'Phục vụ cuối tuần',           'Đón khách, order đồ uống, giữ vệ sinh không gian quán.',                 'F&B',      'Đống Đa, Hà Nội',  3.4, 220000, '08:00 – 14:00', 1, 'cancelled', FALSE, viecgan_vn_ts(-28,'09:00'), viecgan_vn_ts(-25,'08:00'), viecgan_vn_ts(-25,'14:00')),
  (12, 2, 'Phụ bếp ca tối',              'Sơ chế nguyên liệu, hỗ trợ bếp chính giờ cao điểm và dọn bếp cuối ca.', 'Nhà hàng', 'Cầu Giấy, Hà Nội', 2.1, 190000, '17:30 – 22:30', 1, 'cancelled', FALSE, viecgan_vn_ts(-15,'09:00'), viecgan_vn_ts(-12,'17:30'), viecgan_vn_ts(-12,'22:30')),
  (13, 3, 'Phụ tiệc sự kiện hội thảo',   'Set up bàn trà, hỗ trợ check-in và dọn dẹp sau workshop.',               'Sự kiện',  'Ba Đình, Hà Nội',  4.8, 300000, '13:00 – 18:00', 1, 'completed', FALSE, viecgan_vn_ts(-19,'09:00'), viecgan_vn_ts(-16,'13:00'), viecgan_vn_ts(-16,'18:00')),
  (14, 3, 'Phục vụ cuối tuần',           'Đón khách, order đồ uống, giữ vệ sinh không gian quán.',                 'F&B',      'Đống Đa, Hà Nội',  3.4, 220000, '08:00 – 14:00', 1, 'cancelled', FALSE, viecgan_vn_ts(-10,'09:00'), viecgan_vn_ts(-7,'08:00'),  viecgan_vn_ts(-7,'14:00')),
  (15, 3, 'Phụ tiệc sự kiện hội thảo',   'Set up bàn trà, hỗ trợ check-in và dọn dẹp sau workshop.',               'Sự kiện',  'Ba Đình, Hà Nội',  4.8, 300000, '13:00 – 18:00', 1, 'filled',    FALSE, viecgan_vn_ts(-5,'09:00'),  viecgan_vn_ts(-2,'13:00'),  viecgan_vn_ts(-2,'18:00'))
ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('jobs', 'id'), (SELECT MAX(id) FROM jobs));

-- --------------------------------------------------------------------
-- 4. Đơn ứng tuyển lịch sử (applications 2-12)
-- --------------------------------------------------------------------
INSERT INTO applications (id, job_id, worker_id, status, note, created_at, updated_at,
                          cancelled_at, cancelled_by, no_show_reported_at, no_show_response, completed_at, worker_paid_confirmed_at)
VALUES
  -- Minh Anh (4)
  (2,  5,  4, 'completed', '', viecgan_vn_ts(-42,'10:00'), viecgan_vn_ts(-40,'22:35'), NULL, NULL, NULL, NULL, viecgan_vn_ts(-40,'22:35'), viecgan_vn_ts(-39,'09:00')),
  (3,  6,  4, 'completed', '', viecgan_vn_ts(-32,'10:00'), viecgan_vn_ts(-30,'14:05'), NULL, NULL, NULL, NULL, viecgan_vn_ts(-30,'14:05'), viecgan_vn_ts(-29,'09:00')),
  (4,  7,  4, 'completed', '', viecgan_vn_ts(-22,'10:00'), viecgan_vn_ts(-20,'22:35'), NULL, NULL, NULL, NULL, viecgan_vn_ts(-20,'22:35'), viecgan_vn_ts(-19,'09:00')),
  (5,  8,  4, 'cancelled', 'Em bị ốm đột xuất.', viecgan_vn_ts(-12,'10:00'), viecgan_vn_ts(-10,'11:30'), viecgan_vn_ts(-10,'11:30'), 'worker', NULL, NULL, NULL, NULL),
  (10, 13, 4, 'completed', '', viecgan_vn_ts(-18,'10:00'), viecgan_vn_ts(-14,'18:05'), NULL, NULL, NULL, NULL, viecgan_vn_ts(-14,'18:05'), NULL),   -- NTD không bấm, hệ thống tự hoàn thành sau 48 giờ
  (11, 14, 4, 'cancelled', 'Quán hủy ca vì đổi lịch.', viecgan_vn_ts(-9,'10:00'), viecgan_vn_ts(-7,'02:00'), viecgan_vn_ts(-7,'02:00'), 'employer', NULL, NULL, NULL, NULL),
  -- Lê Quốc Bảo (6)
  (6,  9,  6, 'completed', '', viecgan_vn_ts(-47,'10:00'), viecgan_vn_ts(-45,'22:35'), NULL, NULL, NULL, NULL, viecgan_vn_ts(-45,'22:35'), viecgan_vn_ts(-44,'09:00')),
  (7,  10, 6, 'cancelled', 'Em dậy muộn không kịp.', viecgan_vn_ts(-37,'10:00'), viecgan_vn_ts(-35,'05:15'), viecgan_vn_ts(-35,'05:15'), 'worker', NULL, NULL, NULL, NULL),
  (8,  11, 6, 'no_show',   '', viecgan_vn_ts(-27,'10:00'), viecgan_vn_ts(-24,'08:40'), NULL, NULL, viecgan_vn_ts(-25,'08:40'), 'none', NULL, NULL),
  (9,  12, 6, 'no_show',   '', viecgan_vn_ts(-14,'10:00'), viecgan_vn_ts(-11,'18:10'), NULL, NULL, viecgan_vn_ts(-12,'18:10'), 'none', NULL, NULL),
  (12, 15, 6, 'no_show_pending', 'Em có đến nhưng quán không nhận ra em.', viecgan_vn_ts(-8,'10:00'), viecgan_vn_ts(-2,'15:00'), NULL, NULL, viecgan_vn_ts(-2,'13:35'), 'dispute', NULL, NULL)
ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('applications', 'id'), (SELECT MAX(id) FROM applications));

-- --------------------------------------------------------------------
-- 5. Đánh giá hai chiều (reviews 2-11), chỉ hiển thị sau khi cả hai bên đã gửi
-- --------------------------------------------------------------------
INSERT INTO reviews (id, job_id, reviewer_id, reviewee_id, rating, comment, created_at, is_visible, visible_at)
VALUES
  (2,  5,  4, 2, 5, 'Bếp sạch, mọi người hướng dẫn kỹ, trả công đúng hẹn.',            viecgan_vn_ts(-39,'20:00'), TRUE, viecgan_vn_ts(-38,'10:00')),
  (3,  5,  2, 4, 5, 'Bạn làm nhanh, cẩn thận, đến sớm.',                                viecgan_vn_ts(-38,'10:00'), TRUE, viecgan_vn_ts(-38,'10:00')),
  (4,  6,  4, 3, 4, 'Quán đẹp, làm việc ổn, ca hơi đông khách.',                        viecgan_vn_ts(-29,'20:00'), TRUE, viecgan_vn_ts(-28,'10:00')),
  (5,  6,  3, 4, 4, 'Làm tốt, thái độ lịch sự.',                                        viecgan_vn_ts(-28,'10:00'), TRUE, viecgan_vn_ts(-28,'10:00')),
  (6,  7,  4, 2, 5, 'Chủ quán thân thiện, thanh toán ngay cuối ca.',                    viecgan_vn_ts(-19,'20:00'), TRUE, viecgan_vn_ts(-18,'10:00')),
  (7,  7,  2, 4, 5, 'Rất đáng tin cậy, sẽ mời lại.',                                    viecgan_vn_ts(-18,'10:00'), TRUE, viecgan_vn_ts(-18,'10:00')),
  (8,  9,  6, 2, 4, 'Quán ổn, hơi vất vả giờ cao điểm.',                                viecgan_vn_ts(-44,'20:00'), TRUE, viecgan_vn_ts(-43,'10:00')),
  (9,  9,  2, 6, 4, 'Làm đạt yêu cầu, cần chủ động hơn.',                               viecgan_vn_ts(-43,'10:00'), TRUE, viecgan_vn_ts(-43,'10:00')),
  (10, 13, 4, 3, 3, 'Ca ổn nhưng tiền công trả chậm mấy ngày.',                         viecgan_vn_ts(-13,'09:00'), TRUE, viecgan_vn_ts(-13,'11:00')),
  (11, 13, 3, 4, 5, 'Bạn làm việc tốt, hoàn thành đúng yêu cầu.',                       viecgan_vn_ts(-13,'11:00'), TRUE, viecgan_vn_ts(-13,'11:00'))
ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('reviews', 'id'), (SELECT MAX(id) FROM reviews));

-- --------------------------------------------------------------------
-- 6. Khiếu nại (user_reports 1-3)
-- --------------------------------------------------------------------
INSERT INTO user_reports (id, reporter_id, target_user_id, job_id, application_id, category, description, status, admin_note,
                          resolution, penalty_rule_code, penalty_rule_tier, created_at, updated_at)
VALUES
  (1, 4, 3, 13, 10, 'wage_late',
      'Ca kết thúc 18:00 nhưng 4 ngày sau em vẫn chưa nhận được tiền công 300.000đ.',
      'resolved', 'Đã đối chiếu tin nhắn và xác nhận quán trả chậm hơn 24 giờ. Áp dụng BR-REP-10 mức chậm.',
      'confirmed', 'BR-REP-10', 'late', viecgan_vn_ts(-14,'19:00'), viecgan_vn_ts(-12,'10:00')),
  (2, 2, 6, 12, 9, 'misconduct',
      'Sau khi bị báo vắng mặt, bạn này nhắn tin lăng mạ chủ quán.',
      'resolved', 'Đã xem tin nhắn đính kèm, xác nhận vi phạm nhẹ. Áp dụng BR-REP-06 mức nhẹ.',
      'confirmed', 'BR-REP-06', 'minor', viecgan_vn_ts(-8,'09:00'), viecgan_vn_ts(-5,'11:00')),
  (3, 3, 6, 15, 12, 'no_show_dispute',
      'Bạn Bảo không đến ca 13:00 ngày hôm kia và không báo trước. Quán đã chờ đến 13:35.',
      'open', '', NULL, NULL, NULL, viecgan_vn_ts(-2,'13:35'), viecgan_vn_ts(-2,'15:00'))
ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('user_reports', 'id'), (SELECT MAX(id) FROM user_reports));

-- --------------------------------------------------------------------
-- 7. SỔ CÁI ĐIỂM: ghi bằng reputation_apply(), theo thứ tự thời gian của từng người
-- --------------------------------------------------------------------
-- 7.1 Nguyễn Minh Anh (worker 4): 80 -> 93 -> 83 (Giỏi)
SELECT reputation_apply(4, 'BR-REP-16', 'verified', 'user', 4, 'Admin duyệt CCCD', 1, viecgan_vn_ts(-59,'09:00'));
SELECT reputation_apply(4, 'BR-REP-01', 'default', 'application', 2,  'Hoàn thành ca "Phụ bếp ca tối"',          NULL, viecgan_vn_ts(-40,'22:40'));
SELECT reputation_apply(4, 'BR-REP-02', '5',       'review',      3,  'Nhận 5 sao từ Bếp Nhà Mộc',                NULL, viecgan_vn_ts(-38,'10:00'));
SELECT reputation_apply(4, 'BR-REP-01', 'default', 'application', 3,  'Hoàn thành ca "Phục vụ cuối tuần"',       NULL, viecgan_vn_ts(-30,'14:10'));
SELECT reputation_apply(4, 'BR-REP-02', '4',       'review',      5,  'Nhận 4 sao từ The Corner Coffee',          NULL, viecgan_vn_ts(-28,'10:00'));
SELECT reputation_apply(4, 'BR-REP-01', 'default', 'application', 4,  'Hoàn thành ca "Phụ bếp ca tối"',          NULL, viecgan_vn_ts(-20,'22:40'));
SELECT reputation_apply(4, 'BR-REP-02', '5',       'review',      7,  'Nhận 5 sao từ Bếp Nhà Mộc',                NULL, viecgan_vn_ts(-18,'10:00'));
SELECT reputation_apply(4, 'BR-REP-01', 'default', 'application', 10, 'Ca tự động hoàn thành sau 48 giờ',        NULL, viecgan_vn_ts(-14,'18:10'));
SELECT reputation_apply(4, 'BR-REP-02', '5',       'review',      11, 'Nhận 5 sao từ The Corner Coffee',          NULL, viecgan_vn_ts(-13,'11:00'));
SELECT reputation_apply(4, 'BR-REP-03', 'lt4h',    'application', 5,  'Hủy ca "Phụ tiệc sự kiện hội thảo" khi còn 1,5 giờ', NULL, viecgan_vn_ts(-10,'11:30'));

-- 7.2 Bếp Nhà Mộc (employer 2): 80 -> 95,5 (Giỏi)
SELECT reputation_apply(2, 'BR-REP-16', 'verified', 'user', 2, 'Admin duyệt hồ sơ', 1, viecgan_vn_ts(-59,'09:00'));
SELECT reputation_apply(2, 'BR-REP-07', 'default',  'application', 6, 'Xác nhận hoàn thành đúng hạn',          NULL, viecgan_vn_ts(-45,'22:40'));
SELECT reputation_apply(2, 'BR-REP-08', 'on_time',  'application', 6, 'Worker xác nhận đã nhận công',          NULL, viecgan_vn_ts(-44,'09:30'));
SELECT reputation_apply(2, 'BR-REP-02', '4',        'review',      8, 'Nhận 4 sao từ worker',                  NULL, viecgan_vn_ts(-43,'10:00'));
SELECT reputation_apply(2, 'BR-REP-07', 'default',  'application', 2, 'Xác nhận hoàn thành đúng hạn',          NULL, viecgan_vn_ts(-40,'22:40'));
SELECT reputation_apply(2, 'BR-REP-08', 'on_time',  'application', 2, 'Worker xác nhận đã nhận công',          NULL, viecgan_vn_ts(-39,'09:30'));
SELECT reputation_apply(2, 'BR-REP-02', '5',        'review',      2, 'Nhận 5 sao từ worker',                  NULL, viecgan_vn_ts(-38,'10:00'));
SELECT reputation_apply(2, 'BR-REP-07', 'default',  'application', 4, 'Xác nhận hoàn thành đúng hạn',          NULL, viecgan_vn_ts(-20,'22:40'));
SELECT reputation_apply(2, 'BR-REP-08', 'on_time',  'application', 4, 'Worker xác nhận đã nhận công',          NULL, viecgan_vn_ts(-19,'09:30'));
SELECT reputation_apply(2, 'BR-REP-02', '5',        'review',      6, 'Nhận 5 sao từ worker',                  NULL, viecgan_vn_ts(-18,'10:00'));

-- 7.3 The Corner Coffee (employer 3): 80 -> 63,5 (Khá)
SELECT reputation_apply(3, 'BR-REP-16', 'verified', 'user', 3, 'Admin duyệt hồ sơ', 1, viecgan_vn_ts(-59,'09:00'));
SELECT reputation_apply(3, 'BR-REP-07', 'default',  'application', 3,  'Xác nhận hoàn thành đúng hạn',         NULL, viecgan_vn_ts(-30,'14:10'));
SELECT reputation_apply(3, 'BR-REP-08', 'on_time',  'application', 3,  'Worker xác nhận đã nhận công',         NULL, viecgan_vn_ts(-29,'09:30'));
SELECT reputation_apply(3, 'BR-REP-02', '4',        'review',      4,  'Nhận 4 sao từ worker',                 NULL, viecgan_vn_ts(-28,'10:00'));
SELECT reputation_apply(3, 'BR-REP-13', 'default',  'application', 10, 'Quá 48 giờ chưa xác nhận hoàn thành',  NULL, viecgan_vn_ts(-14,'18:10'));
SELECT reputation_apply(3, 'BR-REP-10', 'late',     'report',      1,  'Admin xác nhận chậm trả công hơn 24 giờ (khiếu nại #1)', 1, viecgan_vn_ts(-12,'10:00'));
SELECT reputation_apply(3, 'BR-REP-09', '4to24h',   'application', 11, 'Hủy ca đã nhận người khi còn 6 giờ',   NULL, viecgan_vn_ts(-7,'02:00'));

-- 7.4 Lê Quốc Bảo (worker 6): 80 -> 22,5 (Yếu, bị khóa ứng tuyển 7 ngày)
SELECT reputation_apply(6, 'BR-REP-16', 'verified', 'user', 6, 'Admin duyệt CCCD', 1, viecgan_vn_ts(-49,'09:00'));
SELECT reputation_apply(6, 'BR-REP-01', 'default',  'application', 6, 'Hoàn thành ca "Phụ bếp ca tối"',        NULL, viecgan_vn_ts(-45,'22:40'));
SELECT reputation_apply(6, 'BR-REP-02', '4',        'review',      9, 'Nhận 4 sao từ Bếp Nhà Mộc',             NULL, viecgan_vn_ts(-43,'10:00'));
SELECT reputation_apply(6, 'BR-REP-03', 'lt4h',     'application', 7, 'Hủy ca khi còn 45 phút',                NULL, viecgan_vn_ts(-35,'05:15'));
SELECT reputation_apply(6, 'BR-REP-04', 'first',    'application', 8, 'Bùng ca, không phản hồi trong 24 giờ',  NULL, viecgan_vn_ts(-24,'08:40'));
SELECT reputation_apply(6, 'BR-REP-04', 'repeat',   'application', 9, 'Bùng ca lần 2 trong 30 ngày',           NULL, viecgan_vn_ts(-11,'18:10'));
SELECT reputation_apply(6, 'BR-REP-06', 'minor',    'report',      2, 'Admin xác nhận lăng mạ chủ quán (khiếu nại #2)', 1, viecgan_vn_ts(-5,'11:00'));

-- --------------------------------------------------------------------
-- 8. Kháng nghị đang chờ Admin: Bảo kháng nghị dòng trừ do vi phạm
-- --------------------------------------------------------------------
INSERT INTO reputation_appeals (event_id, user_id, reason, status, created_at)
SELECT e.id, 6, 'Em xin lỗi vì lời nói trong lúc nóng giận, mong Admin xem xét giảm mức trừ.', 'open', viecgan_vn_ts(-4,'20:00')
FROM reputation_events e
WHERE e.user_id = 6 AND e.rule_code = 'BR-REP-06' AND e.ref_type = 'report' AND e.ref_id = 2
ON CONFLICT (event_id) DO NOTHING;

-- --------------------------------------------------------------------
-- 9. Chỉ số hiển thị công khai (demo, 90 ngày gần nhất) và đồng bộ hồ sơ
-- --------------------------------------------------------------------
UPDATE employer_profiles SET on_time_pay_rate = 100.00 WHERE user_id = 2;   -- 3/3 ca trả đúng hạn
UPDATE employer_profiles SET on_time_pay_rate = 50.00  WHERE user_id = 3;   -- 1/2 ca trả đúng hạn

-- --------------------------------------------------------------------
-- 10. Thông báo mẫu cho các sự kiện điểm
-- --------------------------------------------------------------------
INSERT INTO notifications (user_id, title, body, created_at) VALUES
  (4, 'Bạn bị trừ 10 điểm uy tín',
      'Hủy ca "Phụ tiệc sự kiện hội thảo" khi còn dưới 4 giờ (BR-REP-03). Điểm hiện tại: 83. Xem lịch sử để kháng nghị trong 7 ngày.', viecgan_vn_ts(-10,'11:30')),
  (3, 'Khiếu nại chậm trả công đã được xác nhận',
      'Admin xác nhận bạn trả công chậm hơn 24 giờ cho ca "Phụ tiệc sự kiện hội thảo". Điểm uy tín bị trừ 10 (BR-REP-10).', viecgan_vn_ts(-12,'10:00')),
  (6, 'Điểm uy tín giảm xuống mức Yếu',
      'Điểm của bạn còn 22,5. Tài khoản bị hạn chế ứng tuyển 7 ngày. Xem lịch sử để biết lý do và cách kháng nghị.', viecgan_vn_ts(-5,'11:00')),
  (1, 'Có tranh chấp vắng mặt cần phán quyết',
      'The Corner Coffee báo Lê Quốc Bảo vắng mặt ca "Phụ tiệc sự kiện hội thảo"; worker phản đối. Khiếu nại #3 đang chờ xử lý.', viecgan_vn_ts(-2,'15:00'));

DROP FUNCTION IF EXISTS viecgan_vn_ts(INTEGER, TIME);
COMMIT;
