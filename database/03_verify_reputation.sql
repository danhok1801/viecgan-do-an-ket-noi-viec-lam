-- ====================================================================
-- DỰ ÁN: VIỆCGẦN - HỆ THỐNG ĐIỂM UY TÍN
-- TẬP TIN: database/03_verify_reputation.sql
-- Chạy sau 01 và 02. Một bảng kết quả duy nhất, cột ket_qua phải toàn "OK".
-- Dùng được cả khi bảo vệ để chứng minh điểm khớp sổ cái (NFR-07).
-- ====================================================================
WITH ev AS (
  SELECT e.*,
         LAG(score_after) OVER (PARTITION BY user_id ORDER BY created_at, id) AS prev_after,
         ROW_NUMBER()     OVER (PARTITION BY user_id ORDER BY created_at, id) AS rn
  FROM reputation_events e
),
last_ev AS (
  SELECT DISTINCT ON (user_id) user_id, score_after
  FROM reputation_events ORDER BY user_id, created_at DESC, id DESC
),
checks AS (
  -- 1. Điểm và mức của từng tài khoản demo
  SELECT 1 AS stt, 'Minh Anh (worker 4): điểm' AS kiem_tra, '83.0' AS ky_vong,
         (SELECT score::text FROM v_reputation_summary WHERE user_id = 4) AS thuc_te
  UNION ALL SELECT 2, 'Minh Anh: mức', 'gioi', (SELECT level FROM v_reputation_summary WHERE user_id = 4)
  UNION ALL SELECT 3, 'Bếp Nhà Mộc (employer 2): điểm', '95.5', (SELECT score::text FROM v_reputation_summary WHERE user_id = 2)
  UNION ALL SELECT 4, 'Bếp Nhà Mộc: mức', 'gioi', (SELECT level FROM v_reputation_summary WHERE user_id = 2)
  UNION ALL SELECT 5, 'The Corner Coffee (employer 3): điểm', '63.5', (SELECT score::text FROM v_reputation_summary WHERE user_id = 3)
  UNION ALL SELECT 6, 'The Corner Coffee: mức', 'kha', (SELECT level FROM v_reputation_summary WHERE user_id = 3)
  UNION ALL SELECT 7, 'Lê Quốc Bảo (worker 6): điểm', '22.5', (SELECT score::text FROM v_reputation_summary WHERE user_id = 6)
  UNION ALL SELECT 8, 'Lê Quốc Bảo: mức', 'yeu', (SELECT level FROM v_reputation_summary WHERE user_id = 6)
  UNION ALL SELECT 9, 'Trần Văn Hoàng (chờ duyệt CCCD): chưa có điểm', 'chua_co',
         (SELECT CASE WHEN score IS NULL THEN 'chua_co' ELSE score::text END FROM v_reputation_summary WHERE user_id = 5)
  -- 2. Tính nhất quán của sổ cái
  UNION ALL SELECT 10, 'Số dòng sổ cái: Bếp Nhà Mộc / Corner Coffee / Minh Anh / Bảo (theo id user)', '10/7/10/7',
         (SELECT string_agg(c::text, '/' ORDER BY u) FROM (SELECT user_id u, COUNT(*) c FROM reputation_events WHERE user_id IN (4,2,3,6) GROUP BY user_id) t)
  UNION ALL SELECT 11, 'Dòng đầu mỗi người bắt đầu từ 0 và là BR-REP-16', '0',
         (SELECT COUNT(*)::text FROM ev WHERE rn = 1 AND (score_before <> 0 OR rule_code <> 'BR-REP-16'))
  UNION ALL SELECT 12, 'Chuỗi trước/sau liền mạch (không đứt đoạn)', '0',
         (SELECT COUNT(*)::text FROM ev WHERE rn > 1 AND score_before <> prev_after)
  UNION ALL SELECT 13, 'Mỗi dòng: sau = trước + Δ', '0',
         (SELECT COUNT(*)::text FROM reputation_events WHERE score_after <> score_before + delta)
  UNION ALL SELECT 14, 'Điểm trên hồ sơ khớp dòng cuối sổ cái', '0',
         (SELECT COUNT(*)::text FROM last_ev l JOIN v_reputation_summary s ON s.user_id = l.user_id WHERE s.score IS DISTINCT FROM l.score_after)
  UNION ALL SELECT 15, 'Mức trên hồ sơ khớp hàm reputation_level()', '0',
         (SELECT COUNT(*)::text FROM v_reputation_summary WHERE level IS DISTINCT FROM reputation_level(score))
  -- 3. Quy tắc chống lạm dụng (BR-REP-15)
  UNION ALL SELECT 16, 'Không ai vượt trần cộng 4 điểm/ngày', '0',
         (SELECT COUNT(*)::text FROM (
            SELECT user_id, (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date d
            FROM reputation_events WHERE delta > 0 AND rule_code NOT IN ('BR-REP-16','BR-REP-17')
            GROUP BY 1, 2 HAVING SUM(delta) > reputation_setting('daily_positive_cap')) x)
  UNION ALL SELECT 17, 'Không ai vượt trần cộng 10 điểm/7 ngày', '0',
         (SELECT COUNT(*)::text FROM reputation_events a
           WHERE a.delta > 0 AND a.rule_code NOT IN ('BR-REP-16','BR-REP-17')
             AND (SELECT SUM(b.delta) FROM reputation_events b
                   WHERE b.user_id = a.user_id AND b.delta > 0 AND b.rule_code NOT IN ('BR-REP-16','BR-REP-17')
                     AND b.created_at > a.created_at - INTERVAL '7 days' AND b.created_at <= a.created_at)
                 > reputation_setting('weekly_positive_cap'))
  -- 4. Hệ quả theo mức
  UNION ALL SELECT 18, 'Bảo (mức Yếu) đang bị khóa ứng tuyển', 'true',
         (SELECT (apply_locked_until > now())::text FROM worker_profiles WHERE user_id = 6)
  UNION ALL SELECT 19, 'Số lần bùng ca của Bảo', '2', (SELECT no_show_count::text FROM worker_profiles WHERE user_id = 6)
  UNION ALL SELECT 20, 'Minh Anh không bị khóa ứng tuyển', 'true',
         (SELECT (apply_locked_until IS NULL)::text FROM worker_profiles WHERE user_id = 4)
  -- 5. Dữ liệu cho Admin demo
  UNION ALL SELECT 21, 'Khiếu nại đang mở cần phán quyết', '1', (SELECT COUNT(*)::text FROM user_reports WHERE status = 'open')
  UNION ALL SELECT 22, 'Kháng nghị đang chờ', '1', (SELECT COUNT(*)::text FROM reputation_appeals WHERE status = 'open')
  UNION ALL SELECT 23, 'Đơn đang chờ phản hồi vắng mặt (no_show_pending)', '1', (SELECT COUNT(*)::text FROM applications WHERE status = 'no_show_pending')
  UNION ALL SELECT 24, 'Mọi tin đều có giờ bắt đầu và kết thúc ca', '0',
         (SELECT COUNT(*)::text FROM jobs WHERE shift_start_at IS NULL OR shift_end_at IS NULL)
)
SELECT stt, kiem_tra, ky_vong, thuc_te,
       CASE WHEN ky_vong = thuc_te THEN 'OK' ELSE 'SAI' END AS ket_qua
FROM checks
ORDER BY stt;
