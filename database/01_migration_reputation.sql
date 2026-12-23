-- ====================================================================
-- DỰ ÁN: VIỆCGẦN - HỆ THỐNG ĐIỂM UY TÍN
-- TẬP TIN: database/01_migration_reputation.sql
-- CÁCH CHẠY: sau schema.sql (và seed.sql nếu muốn giữ dữ liệu mẫu cũ).
-- Chạy lại nhiều lần được (idempotent). Không xóa/đổi dữ liệu cũ.
-- Tham chiếu: tài liệu "Đặc tả BA: Hệ thống điểm uy tín ViệcGần" (mục 4, 5, 9).
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. jobs: thời điểm ca làm dạng timestamp (khoảng trống G3)
-- --------------------------------------------------------------------
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shift_start_at TIMESTAMPTZ;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shift_end_at   TIMESTAMPTZ;

-- Điền cho các tin cũ từ chuỗi "HH:MM – HH:MM", lấy ngày theo ngày tạo tin (giờ Việt Nam).
-- Tin không đọc được chuỗi giờ thì để NULL; tin MỚI phải bắt buộc có giá trị (kiểm tra ở API).
UPDATE jobs j
SET shift_start_at = ((j.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                      + (x.m[1] || ':' || x.m[2])::time) AT TIME ZONE 'Asia/Ho_Chi_Minh',
    shift_end_at   = ((j.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                      + (x.m[3] || ':' || x.m[4])::time
                      + CASE WHEN (x.m[3] || ':' || x.m[4])::time <= (x.m[1] || ':' || x.m[2])::time
                             THEN INTERVAL '1 day' ELSE INTERVAL '0' END) AT TIME ZONE 'Asia/Ho_Chi_Minh'
FROM (SELECT id, regexp_match(shift, '(\d{1,2}):(\d{2})\D+(\d{1,2}):(\d{2})') AS m FROM jobs) x
WHERE x.id = j.id AND x.m IS NOT NULL AND j.shift_start_at IS NULL;

ALTER TABLE jobs DROP CONSTRAINT IF EXISTS jobs_shift_order_check;
ALTER TABLE jobs ADD CONSTRAINT jobs_shift_order_check
  CHECK (shift_end_at IS NULL OR shift_start_at IS NULL OR shift_end_at > shift_start_at);

-- --------------------------------------------------------------------
-- 2. applications: dấu vết hủy / báo vắng mặt / hoàn thành (G2, G4, G5)
-- --------------------------------------------------------------------
ALTER TABLE applications ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS cancelled_by VARCHAR(10)
  CHECK (cancelled_by IN ('worker', 'employer', 'system'));
ALTER TABLE applications ADD COLUMN IF NOT EXISTS no_show_reported_at TIMESTAMPTZ;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS no_show_response VARCHAR(10)
  CHECK (no_show_response IN ('agree', 'dispute', 'none'));
ALTER TABLE applications ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS worker_paid_confirmed_at TIMESTAMPTZ;

-- Thêm trạng thái chờ phản hồi vắng mặt
ALTER TABLE applications DROP CONSTRAINT IF EXISTS applications_status_check;
ALTER TABLE applications ADD CONSTRAINT applications_status_check
  CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled', 'completed', 'no_show', 'no_show_pending'));

-- --------------------------------------------------------------------
-- 3. reviews: hiển thị sau khi cả hai bên đã gửi (chống trả đũa)
--    Giá trị mặc định TRUE để backend hiện tại chạy bình thường;
--    backend mới sẽ chủ động ghi FALSE khi tạo review.
-- --------------------------------------------------------------------
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS visible_at TIMESTAMPTZ;
UPDATE reviews SET visible_at = created_at WHERE visible_at IS NULL AND is_visible;

-- --------------------------------------------------------------------
-- 4. Danh mục khiếu nại chuẩn hóa (mục 7.3) và cột phán quyết cho user_reports
--    Chưa ép CHECK lên user_reports.category để không làm hỏng giao diện hiện tại.
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS report_categories (
  code VARCHAR(40) PRIMARY KEY,
  name_vi VARCHAR(120) NOT NULL,
  default_rule_code VARCHAR(20),
  default_rule_tier VARCHAR(30)
);

ALTER TABLE user_reports ADD COLUMN IF NOT EXISTS application_id INTEGER REFERENCES applications(id) ON DELETE SET NULL;
ALTER TABLE user_reports ADD COLUMN IF NOT EXISTS resolution VARCHAR(15)
  CHECK (resolution IN ('confirmed', 'rejected', 'insufficient'));
ALTER TABLE user_reports ADD COLUMN IF NOT EXISTS penalty_rule_code VARCHAR(20);
ALTER TABLE user_reports ADD COLUMN IF NOT EXISTS penalty_rule_tier VARCHAR(30);

-- --------------------------------------------------------------------
-- 5. Cột điểm đã tính sẵn trên hồ sơ (NFR-08). NULL = chưa được cấp điểm.
-- --------------------------------------------------------------------
ALTER TABLE worker_profiles ADD COLUMN IF NOT EXISTS reputation_score NUMERIC(4,1)
  CHECK (reputation_score BETWEEN 0 AND 100);
ALTER TABLE worker_profiles ADD COLUMN IF NOT EXISTS reputation_level VARCHAR(5)
  CHECK (reputation_level IN ('yeu', 'kha', 'gioi'));
ALTER TABLE worker_profiles ADD COLUMN IF NOT EXISTS no_show_count INTEGER NOT NULL DEFAULT 0 CHECK (no_show_count >= 0);
ALTER TABLE worker_profiles ADD COLUMN IF NOT EXISTS apply_locked_until TIMESTAMPTZ;

ALTER TABLE employer_profiles ADD COLUMN IF NOT EXISTS reputation_score NUMERIC(4,1)
  CHECK (reputation_score BETWEEN 0 AND 100);
ALTER TABLE employer_profiles ADD COLUMN IF NOT EXISTS reputation_level VARCHAR(5)
  CHECK (reputation_level IN ('yeu', 'kha', 'gioi'));
ALTER TABLE employer_profiles ADD COLUMN IF NOT EXISTS on_time_pay_rate NUMERIC(5,2)
  CHECK (on_time_pay_rate BETWEEN 0 AND 100);

-- --------------------------------------------------------------------
-- 6. Cấu hình và quy tắc (Admin chỉnh được, không hard-code)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reputation_settings (
  key VARCHAR(50) PRIMARY KEY,
  value NUMERIC NOT NULL,
  description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS reputation_rules (
  code VARCHAR(20) NOT NULL,
  tier VARCHAR(30) NOT NULL DEFAULT 'default',
  role VARCHAR(10) NOT NULL CHECK (role IN ('worker', 'employer', 'all')),
  name VARCHAR(160) NOT NULL,
  delta NUMERIC(4,1) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (code, tier)
);

CREATE TABLE IF NOT EXISTS reputation_events (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rule_code VARCHAR(20) NOT NULL,
  rule_tier VARCHAR(30) NOT NULL,
  delta NUMERIC(4,1) NOT NULL,
  score_before NUMERIC(4,1) NOT NULL CHECK (score_before BETWEEN 0 AND 100),
  score_after  NUMERIC(4,1) NOT NULL CHECK (score_after BETWEEN 0 AND 100),
  ref_type VARCHAR(12) NOT NULL CHECK (ref_type IN ('application', 'review', 'report', 'user', 'system', 'event')),
  ref_id INTEGER NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,   -- NULL = hệ thống tự ghi
  reversed_of INTEGER REFERENCES reputation_events(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (rule_code, rule_tier) REFERENCES reputation_rules(code, tier),
  UNIQUE (user_id, rule_code, rule_tier, ref_type, ref_id)      -- không ghi trùng (NFR-05)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_rep_events_reversed_of ON reputation_events(reversed_of) WHERE reversed_of IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_rep_events_user ON reputation_events(user_id, created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS reputation_appeals (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL UNIQUE REFERENCES reputation_events(id) ON DELETE CASCADE,  -- mỗi dòng 1 lần kháng nghị
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'accepted', 'rejected')),
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_rep_appeals_status ON reputation_appeals(status, created_at DESC);

-- Sổ cái bất biến (NFR-07): chặn UPDATE/DELETE trực tiếp. Hành động dây chuyền của khóa ngoại
-- (xóa user -> xóa sổ cái của họ; xóa admin -> created_by về NULL) chạy ở độ sâu trigger >= 2 nên vẫn được phép.
CREATE OR REPLACE FUNCTION reputation_events_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF pg_trigger_depth() = 1 THEN
    RAISE EXCEPTION 'reputation_events là sổ cái bất biến: dùng reputation_reverse() để đảo dấu thay vì sửa/xóa';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_reputation_events_immutable ON reputation_events;
CREATE TRIGGER trg_reputation_events_immutable
  BEFORE UPDATE OR DELETE ON reputation_events
  FOR EACH ROW EXECUTE FUNCTION reputation_events_immutable();

-- --------------------------------------------------------------------
-- 7. Dữ liệu cấu hình: giá trị mặc định ĐỀ XUẤT trong tài liệu BA
-- --------------------------------------------------------------------
INSERT INTO reputation_settings (key, value, description) VALUES
  ('level_good_min',               70,  'Từ mức này trở lên là Giỏi'),
  ('level_fair_min',               30,  'Từ mức này trở lên là Khá; dưới là Yếu'),
  ('new_user_shift_threshold',      3,  'Dưới số ca hoàn thành này hiển thị nhãn Mới, chưa hưởng ưu đãi Giỏi'),
  ('daily_positive_cap',            4,  'BR-REP-15: tối đa điểm cộng mỗi ngày'),
  ('weekly_positive_cap',          10,  'BR-REP-15: tối đa điểm cộng trong 7 ngày'),
  ('pair_limit_shifts',             3,  'BR-REP-15: từ ca thứ 4 với cùng đối tác trong cửa sổ thì không cộng (áp dụng ở tầng ứng dụng)'),
  ('pair_window_days',             30,  'Cửa sổ tính cho pair_limit_shifts'),
  ('cancel_free_hours',            24,  'Hủy sớm hơn mức này: không phạt (worker)'),
  ('cancel_mid_hours',              4,  'Ranh giới giữa mức phạt trung bình và nặng khi hủy'),
  ('no_show_grace_minutes',        30,  'NTD chỉ được báo vắng mặt sau giờ bắt đầu + số phút này'),
  ('no_show_report_window_hours',  12,  'NTD phải báo vắng mặt trong số giờ này'),
  ('no_show_response_hours',       24,  'Worker phản hồi trong số giờ này, quá hạn xem như đồng ý'),
  ('auto_complete_hours',          48,  'Tự động hoàn thành ca sau số giờ kể từ giờ kết thúc'),
  ('review_window_days',            7,  'Review hai chiều tự hiển thị sau số ngày này'),
  ('appeal_window_days',            7,  'Hạn kháng nghị một dòng trừ điểm'),
  ('appeal_sla_working_days',       3,  'Admin trả lời kháng nghị/khiếu nại trong số ngày làm việc'),
  ('recovery_days',                30,  'BR-REP-14: số ngày sạch để được phục hồi'),
  ('recovery_ceiling',             80,  'BR-REP-14: chỉ phục hồi đến mức này'),
  ('yeu_apply_lock_days',           7,  'Worker xuống mức Yếu bị khóa ứng tuyển số ngày này'),
  ('kha_max_pending_applications',  3,  'Worker mức Khá: tối đa số đơn đang chờ cùng lúc'),
  ('yeu_max_open_jobs',             1,  'Employer mức Yếu: tối đa số tin đang mở cùng lúc')
ON CONFLICT (key) DO NOTHING;

INSERT INTO reputation_rules (code, tier, role, name, delta, is_active) VALUES
  ('BR-REP-01', 'default',            'worker',   'Hoàn thành ca',                                   2, TRUE),
  ('BR-REP-02', '5',                  'all',      'Được đánh giá 5 sao',                             1.5, TRUE),
  ('BR-REP-02', '4',                  'all',      'Được đánh giá 4 sao',                             0.5, TRUE),
  ('BR-REP-02', '3',                  'all',      'Được đánh giá 3 sao',                             0, TRUE),
  ('BR-REP-02', '2',                  'all',      'Được đánh giá 2 sao',                            -1.5, TRUE),
  ('BR-REP-02', '1',                  'all',      'Được đánh giá 1 sao',                            -3, TRUE),
  ('BR-REP-03', 'gte24h',             'worker',   'Hủy sau khi được nhận, còn từ 24 giờ',            0, TRUE),
  ('BR-REP-03', '4to24h',             'worker',   'Hủy sau khi được nhận, còn 4-24 giờ',            -5, TRUE),
  ('BR-REP-03', 'lt4h',               'worker',   'Hủy sau khi được nhận, còn dưới 4 giờ',         -10, TRUE),
  ('BR-REP-03', 'exempt',             'worker',   'Hủy do NTD đổi giờ/lương/địa điểm, Admin ẩn tin hoặc khóa NTD (miễn phạt)', 0, TRUE),
  ('BR-REP-04', 'first',              'worker',   'Bùng ca (lần đầu trong 30 ngày)',               -15, TRUE),
  ('BR-REP-04', 'repeat',             'worker',   'Bùng ca (lặp lại trong 30 ngày)',               -25, TRUE),
  ('BR-REP-05', 'default',            'worker',   'Đến đúng giờ (check-in, giai đoạn 2)',            1, FALSE),
  ('BR-REP-06', 'minor',              'worker',   'Vi phạm nhẹ được Admin xác nhận',               -10, TRUE),
  ('BR-REP-06', 'major',              'worker',   'Vi phạm nặng được Admin xác nhận',              -25, TRUE),
  ('BR-REP-06', 'severe',             'worker',   'Giả mạo giấy tờ được Admin xác nhận',          -50, TRUE),
  ('BR-REP-07', 'default',            'employer', 'Xác nhận hoàn thành đúng hạn',                    2, TRUE),
  ('BR-REP-08', 'on_time',            'employer', 'Trả công đúng hạn (worker xác nhận)',             2, TRUE),
  ('BR-REP-08', 'after72h',           'employer', 'Trả công, quá 72 giờ không ai khiếu nại',         1, TRUE),
  ('BR-REP-09', 'gte24h',             'employer', 'Hủy ca đã nhận người, còn từ 24 giờ',            -2, TRUE),
  ('BR-REP-09', '4to24h',             'employer', 'Hủy ca đã nhận người, còn 4-24 giờ',             -8, TRUE),
  ('BR-REP-09', 'lt4h',               'employer', 'Hủy ca đã nhận người, còn dưới 4 giờ',          -15, TRUE),
  ('BR-REP-10', 'late',               'employer', 'Chậm trả công hơn 24 giờ (Admin xác nhận)',     -10, TRUE),
  ('BR-REP-10', 'unpaid',             'employer', 'Không trả hoặc trả thiếu công (Admin xác nhận)', -30, TRUE),
  ('BR-REP-11', 'misleading',         'employer', 'Tin đăng sai sự thật (Admin xác nhận)',         -10, TRUE),
  ('BR-REP-11', 'illegal_fee',        'employer', 'Thu tiền cọc/phí môi giới (Admin xác nhận)',    -30, TRUE),
  ('BR-REP-12', 'default',            'employer', 'Báo vắng mặt sai (Admin phán quyết)',           -10, TRUE),
  ('BR-REP-13', 'default',            'employer', 'Quên xác nhận hoàn thành quá 48 giờ',            -3, TRUE),
  ('BR-REP-14', 'default',            'all',      'Phục hồi sau 30 ngày sạch',                        2, TRUE),
  ('BR-REP-16', 'verified',           'all',      'Điểm khởi đầu sau khi Admin duyệt CCCD (worker và employer)', 80, TRUE),
  ('BR-REP-17', 'reversal',           'all',      'Gỡ phạt / đảo dấu (giá trị lấy theo dòng gốc)',    0, TRUE)
ON CONFLICT (code, tier) DO NOTHING;

INSERT INTO report_categories (code, name_vi, default_rule_code, default_rule_tier) VALUES
  ('no_show_dispute', 'Tranh chấp vắng mặt',           'BR-REP-04', 'first'),
  ('wage_late',       'Chậm trả công',                  'BR-REP-10', 'late'),
  ('wage_unpaid',     'Không trả / trả thiếu công',     'BR-REP-10', 'unpaid'),
  ('fake_listing',    'Tin đăng sai sự thật',           'BR-REP-11', 'misleading'),
  ('illegal_fee',     'Thu tiền cọc / phí môi giới',    'BR-REP-11', 'illegal_fee'),
  ('misconduct',      'Thái độ / hành vi không phù hợp','BR-REP-06', 'minor'),
  ('fake_identity',   'Giả mạo giấy tờ',                'BR-REP-06', 'severe'),
  ('review_abuse',    'Đánh giá sai mục đích',          'BR-REP-17', 'reversal'),
  ('other',           'Khác (Admin tự quyết định)',     NULL,        NULL)
ON CONFLICT (code) DO NOTHING;

-- --------------------------------------------------------------------
-- 8. Hàm dùng chung: đây là "đặc tả chạy được" của các quy tắc
--    (backend Node có thể gọi trực tiếp hoặc port logic tương đương)
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION reputation_setting(p_key TEXT) RETURNS NUMERIC
LANGUAGE sql STABLE AS $$ SELECT value FROM reputation_settings WHERE key = p_key $$;

CREATE OR REPLACE FUNCTION reputation_level(p_score NUMERIC) RETURNS TEXT
LANGUAGE sql STABLE AS $$
  SELECT CASE
    WHEN p_score IS NULL THEN NULL
    WHEN p_score >= reputation_setting('level_good_min') THEN 'gioi'
    WHEN p_score >= reputation_setting('level_fair_min') THEN 'kha'
    ELSE 'yeu'
  END
$$;

-- Ghi một sự kiện điểm. Trả về mức điểm thực tế đã áp (có thể bị trần cắt bớt),
-- hoặc NULL nếu sự kiện này đã được ghi trước đó (an toàn khi gọi lại).
-- Quy tắc đã cài: tra Δ từ reputation_rules, idempotent, trần cộng/ngày và/tuần
-- (BR-REP-15, không tính BR-REP-16/17), kẹp 0-100, cập nhật hồ sơ, khóa ứng tuyển khi
-- worker rơi xuống Yếu, đếm bùng ca. KHÔNG cài ở đây: giới hạn theo cặp đối tác.
CREATE OR REPLACE FUNCTION reputation_apply(
  p_user INTEGER, p_code TEXT, p_tier TEXT, p_ref_type TEXT, p_ref_id INTEGER,
  p_reason TEXT DEFAULT '', p_created_by INTEGER DEFAULT NULL,
  p_at TIMESTAMPTZ DEFAULT NOW(), p_delta_override NUMERIC DEFAULT NULL,
  p_reversed_of INTEGER DEFAULT NULL
) RETURNS NUMERIC LANGUAGE plpgsql AS $$
DECLARE
  r reputation_rules%ROWTYPE;
  last_ev reputation_events%ROWTYPE;
  v_role TEXT; v_before NUMERIC; v_delta NUMERIC; v_after NUMERIC;
  v_day NUMERIC; v_week NUMERIC; v_old_level TEXT; v_new_level TEXT; v_note TEXT := p_reason;
BEGIN
  SELECT * INTO r FROM reputation_rules WHERE code = p_code AND tier = p_tier AND is_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'Quy tắc %/% không tồn tại hoặc đang tắt', p_code, p_tier; END IF;

  SELECT role INTO v_role FROM users WHERE id = p_user FOR UPDATE;   -- khóa chuỗi điểm của user
  IF v_role IS NULL THEN RAISE EXCEPTION 'Không có user %', p_user; END IF;
  IF v_role NOT IN ('worker', 'employer') THEN
    RAISE EXCEPTION 'User % (%) không thuộc diện chấm điểm uy tín', p_user, v_role;
  END IF;
  IF r.role <> 'all' AND r.role <> v_role THEN
    RAISE EXCEPTION 'Quy tắc %/% dành cho %, không áp cho user % (%)', p_code, p_tier, r.role, p_user, v_role;
  END IF;

  IF EXISTS (SELECT 1 FROM reputation_events
             WHERE user_id = p_user AND rule_code = p_code AND rule_tier = p_tier
               AND ref_type = p_ref_type AND ref_id = p_ref_id) THEN
    RETURN NULL;
  END IF;

  SELECT * INTO last_ev FROM reputation_events WHERE user_id = p_user ORDER BY created_at DESC, id DESC LIMIT 1;
  IF FOUND THEN
    IF p_at < last_ev.created_at THEN
      RAISE EXCEPTION 'Sự kiện phải ghi theo thứ tự thời gian (user %, % < %)', p_user, p_at, last_ev.created_at;
    END IF;
    v_before := last_ev.score_after;
  ELSIF p_code = 'BR-REP-16' THEN
    v_before := 0;
  ELSE
    RAISE EXCEPTION 'User % chưa được cấp điểm khởi đầu (BR-REP-16)', p_user;
  END IF;

  v_delta := COALESCE(p_delta_override, r.delta);

  IF v_delta > 0 AND p_code NOT IN ('BR-REP-16', 'BR-REP-17') THEN
    SELECT COALESCE(SUM(delta), 0) INTO v_day FROM reputation_events
     WHERE user_id = p_user AND delta > 0 AND rule_code NOT IN ('BR-REP-16', 'BR-REP-17')
       AND (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (p_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
    SELECT COALESCE(SUM(delta), 0) INTO v_week FROM reputation_events
     WHERE user_id = p_user AND delta > 0 AND rule_code NOT IN ('BR-REP-16', 'BR-REP-17')
       AND created_at > p_at - INTERVAL '7 days' AND created_at <= p_at;
    IF v_delta > reputation_setting('daily_positive_cap') - v_day
       OR v_delta > reputation_setting('weekly_positive_cap') - v_week THEN
      v_delta := GREATEST(0, LEAST(v_delta,
                                   reputation_setting('daily_positive_cap') - v_day,
                                   reputation_setting('weekly_positive_cap') - v_week));
      v_note := trim(v_note || ' (đã áp trần cộng điểm)');
    END IF;
  END IF;

  v_after := LEAST(100, GREATEST(0, v_before + v_delta));
  v_delta := v_after - v_before;

  INSERT INTO reputation_events (user_id, rule_code, rule_tier, delta, score_before, score_after,
                                 ref_type, ref_id, reason, created_by, reversed_of, created_at)
  VALUES (p_user, p_code, p_tier, v_delta, v_before, v_after, p_ref_type, p_ref_id, v_note, p_created_by, p_reversed_of, p_at);

  v_old_level := reputation_level(v_before);
  v_new_level := reputation_level(v_after);

  IF v_role = 'worker' THEN
    UPDATE worker_profiles SET reputation_score = v_after, reputation_level = v_new_level,
           no_show_count = no_show_count + CASE WHEN p_code = 'BR-REP-04' THEN 1 ELSE 0 END,
           apply_locked_until = CASE
             WHEN v_new_level = 'yeu' AND COALESCE(v_old_level, '') <> 'yeu'
               THEN p_at + make_interval(days => reputation_setting('yeu_apply_lock_days')::int)
             WHEN p_code = 'BR-REP-17' AND v_new_level <> 'yeu' THEN NULL   -- gỡ phạt đưa về Khá trở lên: mở khóa
             ELSE apply_locked_until END
     WHERE user_id = p_user;
  ELSE
    UPDATE employer_profiles SET reputation_score = v_after, reputation_level = v_new_level
     WHERE user_id = p_user;
  END IF;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User % chưa có hồ sơ (%_profiles), không thể lưu điểm', p_user, v_role;
  END IF;

  RETURN v_delta;
END $$;

-- Gỡ phạt (BR-REP-17): ghi dòng đảo dấu, không xóa dòng cũ.
CREATE OR REPLACE FUNCTION reputation_reverse(
  p_event_id INTEGER, p_admin INTEGER, p_reason TEXT, p_at TIMESTAMPTZ DEFAULT NOW()
) RETURNS NUMERIC LANGUAGE plpgsql AS $$
DECLARE ev reputation_events%ROWTYPE; v_applied NUMERIC;
BEGIN
  IF COALESCE(trim(p_reason), '') = '' THEN RAISE EXCEPTION 'Gỡ phạt bắt buộc có lý do'; END IF;
  SELECT * INTO ev FROM reputation_events WHERE id = p_event_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Không có sự kiện %', p_event_id; END IF;
  IF ev.rule_code = 'BR-REP-17' THEN RAISE EXCEPTION 'Không đảo dấu một dòng đảo dấu'; END IF;
  IF ev.delta = 0 THEN RAISE EXCEPTION 'Dòng % có Δ = 0, không cần gỡ', p_event_id; END IF;
  v_applied := reputation_apply(ev.user_id, 'BR-REP-17', 'reversal', 'event', p_event_id,
                                p_reason, p_admin, p_at, -ev.delta, ev.id);
  IF v_applied IS NULL THEN RAISE EXCEPTION 'Dòng % đã được gỡ trước đó', p_event_id; END IF;
  RETURN v_applied;
END $$;

-- --------------------------------------------------------------------
-- 9. View tiện cho Admin/demo
-- --------------------------------------------------------------------
CREATE OR REPLACE VIEW v_reputation_summary AS
SELECT u.id AS user_id, u.full_name, u.role,
       COALESCE(wp.reputation_score, ep.reputation_score) AS score,
       COALESCE(wp.reputation_level, ep.reputation_level) AS level,
       wp.no_show_count, wp.apply_locked_until, wp.completed_jobs_count
FROM users u
LEFT JOIN worker_profiles wp ON wp.user_id = u.id
LEFT JOIN employer_profiles ep ON ep.user_id = u.id
WHERE u.role IN ('worker', 'employer');
