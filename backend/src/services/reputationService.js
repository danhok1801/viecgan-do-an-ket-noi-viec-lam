import { pool } from '../config/db.js';

/**
 * Áp dụng điểm uy tín cho người dùng thông qua hàm PostgreSQL reputation_apply
 * Đảm bảo: Sổ cái bất biến, trần ngày/tuần, kẹp 0-100, khóa ứng tuyển nếu rơi xuống Yếu
 */
export async function applyReputation({
  userId,
  ruleCode,
  ruleTier = 'default',
  refType,
  refId,
  reason = '',
  createdBy = null,
  client = null
}) {
  const runner = client || pool;
  const result = await runner.query(
    `SELECT reputation_apply($1, $2, $3, $4, $5, $6, $7) AS delta`,
    [userId, ruleCode, ruleTier, refType, refId, reason, createdBy]
  );
  const delta = result.rows[0]?.delta;

  if (delta !== null && delta !== undefined) {
    // Gửi thông báo cho người dùng về biến động điểm
    const deltaNum = Number(delta);
    let title = 'Điểm uy tín ViệcGần';
    if (deltaNum > 0) {
      title = `Bạn được cộng ${deltaNum} điểm uy tín! 🌟`;
    } else if (deltaNum < 0) {
      title = `Bạn bị trừ ${Math.abs(deltaNum)} điểm uy tín ⚠️`;
    }

    const body = `${reason || 'Biến động điểm uy tín từ hệ thống'}. Chi tiết xem trong hồ sơ cá nhân.`;
    try {
      await runner.query(
        'INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)',
        [userId, title, body]
      );
    } catch (e) {
      console.warn('Không thể tạo thông báo điểm uy tín:', e.message);
    }
  }

  return delta;
}

/**
 * Đảo dấu / Gỡ phạt cho một dòng trong sổ cái (BR-REP-17)
 */
export async function reverseReputation({ eventId, adminId, reason, client = null }) {
  const runner = client || pool;
  const result = await runner.query(
    `SELECT reputation_reverse($1, $2, $3) AS delta`,
    [eventId, adminId, reason]
  );
  const delta = result.rows[0]?.delta;

  if (delta !== null && delta !== undefined) {
    // Lấy thông tin user của event này để gửi thông báo
    const evRes = await runner.query('SELECT user_id FROM reputation_events WHERE id = $1', [eventId]);
    if (evRes.rowCount > 0) {
      const userId = evRes.rows[0].user_id;
      await runner.query(
        'INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)',
        [
          userId,
          'Kháng nghị điểm uy tín được chấp thuận 🎉',
          `Quản trị viên đã chấp thuận kháng nghị và hoàn trả lại ${delta} điểm uy tín. Lý do: ${reason}`
        ]
      );
    }
  }

  return delta;
}

/**
 * BR-REP-15: Giới hạn theo cặp đối tác
 * Kiểm tra xem người lao động và nhà tuyển dụng này đã hoàn thành >= 3 ca trong 30 ngày qua chưa.
 * Nếu đã >= 3 ca, trả về false (không cộng điểm hoàn thành cho ca thứ 4 trở đi).
 */
export async function checkPairLimit(workerId, employerId, client = null) {
  const runner = client || pool;
  const query = `
    SELECT COUNT(*)::int AS count
    FROM applications a
    JOIN jobs j ON j.id = a.job_id
    WHERE a.worker_id = $1 AND j.employer_id = $2 AND a.status = 'completed'
      AND a.completed_at > NOW() - INTERVAL '30 days'
  `;
  const result = await runner.query(query, [workerId, employerId]);
  const count = result.rows[0]?.count || 0;
  return count < 3; // true nếu chưa vượt giới hạn
}

/**
 * Tính toán mức phạt hủy ca theo giờ bắt đầu ca làm
 * Trả về: { ruleCode, ruleTier, delta, hoursRemaining, message }
 */
export function calculateCancellationPenalty(shiftStartAt, role = 'worker') {
  if (!shiftStartAt) {
    return {
      ruleCode: role === 'worker' ? 'BR-REP-03' : 'BR-REP-09',
      ruleTier: 'gte24h',
      delta: role === 'worker' ? 0 : -2,
      hoursRemaining: null,
      message: 'Ca làm chưa có mốc giờ cụ thể.'
    };
  }

  const now = new Date();
  const shiftTime = new Date(shiftStartAt);
  const diffMs = shiftTime.getTime() - now.getTime();
  const hoursRemaining = diffMs / (1000 * 60 * 60);

  if (role === 'worker') {
    if (hoursRemaining >= 24) {
      return {
        ruleCode: 'BR-REP-03',
        ruleTier: 'gte24h',
        delta: 0,
        hoursRemaining,
        message: 'Hủy trước ca từ 24 giờ trở lên: Không bị trừ điểm uy tín.'
      };
    } else if (hoursRemaining >= 4) {
      return {
        ruleCode: 'BR-REP-03',
        ruleTier: '4to24h',
        delta: -5,
        hoursRemaining,
        message: 'Hủy khi còn từ 4 đến 24 giờ trước ca: Bị trừ 5 điểm uy tín (BR-REP-03).'
      };
    } else {
      return {
        ruleCode: 'BR-REP-03',
        ruleTier: 'lt4h',
        delta: -10,
        hoursRemaining,
        message: 'Hủy sát giờ (dưới 4 giờ trước ca): Bị trừ 10 điểm uy tín (BR-REP-03).'
      };
    }
  } else {
    // Employer hủy ca đã nhận worker
    if (hoursRemaining >= 24) {
      return {
        ruleCode: 'BR-REP-09',
        ruleTier: 'gte24h',
        delta: -2,
        hoursRemaining,
        message: 'Hủy ca khi còn từ 24 giờ trở lên: Bị trừ 2 điểm uy tín (BR-REP-09).'
      };
    } else if (hoursRemaining >= 4) {
      return {
        ruleCode: 'BR-REP-09',
        ruleTier: '4to24h',
        delta: -8,
        hoursRemaining,
        message: 'Hủy ca khi còn từ 4 đến 24 giờ trước ca: Bị trừ 8 điểm uy tín (BR-REP-09).'
      };
    } else {
      return {
        ruleCode: 'BR-REP-09',
        ruleTier: 'lt4h',
        delta: -15,
        hoursRemaining,
        message: 'Hủy ca sát giờ (dưới 4 giờ trước ca): Bị trừ 15 điểm uy tín (BR-REP-09).'
      };
    }
  }
}

/**
 * Lấy thông tin tổng quan điểm uy tín của một người dùng (Bao gồm tỷ lệ chuyên cần 90 ngày)
 */
export async function getUserReputationSummary(userId) {
  const query = `
    SELECT u.id, u.full_name, u.role, u.is_verified, u.verification_status,
           wp.reputation_score AS worker_score, wp.reputation_level AS worker_level,
           wp.no_show_count, wp.apply_locked_until, wp.completed_jobs_count,
           ep.reputation_score AS employer_score, ep.reputation_level AS employer_level,
           ep.on_time_pay_rate, ep.total_jobs_posted
    FROM users u
    LEFT JOIN worker_profiles wp ON wp.user_id = u.id
    LEFT JOIN employer_profiles ep ON ep.user_id = u.id
    WHERE u.id = $1
  `;
  const result = await pool.query(query, [userId]);
  if (!result.rowCount) return null;

  const row = result.rows[0];
  const role = row.role;
  const score = role === 'worker' ? row.worker_score : row.employer_score;
  const level = role === 'worker' ? row.worker_level : row.employer_level;
  const completedCount = Number(row.completed_jobs_count || 0);
  const isNew = completedCount < 3;
  const isLocked = role === 'worker' && row.apply_locked_until && new Date(row.apply_locked_until) > new Date();

  // Tính tỷ lệ chuyên cần 90 ngày gần nhất của Worker
  let attendanceRate90d = null;
  if (role === 'worker') {
    const statsQuery = `
      SELECT
        COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_count,
        COUNT(*) FILTER (WHERE status = 'cancelled' AND cancelled_by = 'worker')::int AS cancelled_count,
        COUNT(*) FILTER (WHERE status = 'no_show')::int AS no_show_count
      FROM applications
      WHERE worker_id = $1 AND updated_at > NOW() - INTERVAL '90 days'
    `;
    const statsRes = await pool.query(statsQuery, [userId]);
    const s = statsRes.rows[0];
    const totalShifts = (s?.completed_count || 0) + (s?.cancelled_count || 0) + (s?.no_show_count || 0);
    if (totalShifts > 0) {
      attendanceRate90d = Math.round(((s.completed_count || 0) / totalShifts) * 100);
    } else {
      attendanceRate90d = 100; // Mặc định nếu chưa có ca làm vi phạm
    }
  }

  return {
    userId: row.id,
    fullName: row.full_name,
    role: row.role,
    score: score !== null ? Number(score) : null,
    level: level || (score === null ? 'chua_co' : 'yeu'),
    isNew,
    isLocked,
    applyLockedUntil: row.apply_locked_until,
    noShowCount: row.no_show_count || 0,
    completedJobsCount: completedCount,
    attendanceRate90d,
    onTimePayRate: row.on_time_pay_rate !== null ? Number(row.on_time_pay_rate) : null
  };
}

/**
 * Lấy lịch sử biến động sổ cái điểm của người dùng kèm thông tin kháng nghị
 */
export async function getUserReputationLedger(userId, limit = 50, offset = 0) {
  const query = `
    SELECT e.id, e.rule_code, e.rule_tier, e.delta, e.score_before, e.score_after,
           e.ref_type, e.ref_id, e.reason, e.reversed_of, e.created_at,
           r.name AS rule_name,
           a.id AS appeal_id, a.status AS appeal_status, a.reason AS appeal_reason,
           a.admin_note AS appeal_admin_note, a.created_at AS appeal_created_at
    FROM reputation_events e
    LEFT JOIN reputation_rules r ON r.code = e.rule_code AND r.tier = e.rule_tier
    LEFT JOIN reputation_appeals a ON a.event_id = e.id
    WHERE e.user_id = $1
    ORDER BY e.created_at DESC, e.id DESC
    LIMIT $2 OFFSET $3
  `;
  const result = await pool.query(query, [userId, limit, offset]);

  return result.rows.map(row => {
    const isDeduction = Number(row.delta) < 0;
    const daysSince = (new Date() - new Date(row.created_at)) / (1000 * 60 * 60 * 24);
    const canAppeal = isDeduction && daysSince <= 7 && !row.appeal_status;
    let cleanReason = row.reason || '';
    if (cleanReason.includes('?')) {
      cleanReason = cleanReason.replace(/\(?\?+.*tr\?+n.*\)?/gi, '(đã áp trần cộng điểm)');
    }

    return {
      ...row,
      reason: cleanReason,
      delta: Number(row.delta),
      score_before: Number(row.score_before),
      score_after: Number(row.score_after),
      canAppeal
    };
  });
}
