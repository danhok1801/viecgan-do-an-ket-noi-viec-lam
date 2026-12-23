import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import * as reputationService from '../services/reputationService.js';
import { processAutoLockExpiredJobs } from '../services/cronService.js';

export async function getMe(req, res, next) {
  try {
    const query = `
      SELECT u.id, u.full_name, u.email, u.role, u.phone, u.age, u.avatar_url, u.business_photo, u.id_card_front, u.id_card_back,
             u.is_verified, u.verification_status, u.verification_note, u.is_locked, u.lock_reason, u.created_at,
             wp.skills, wp.experience, wp.availability, wp.address, wp.rating AS worker_rating,
             wp.reputation_score AS worker_reputation_score, wp.reputation_level AS worker_reputation_level,
             wp.no_show_count, wp.apply_locked_until, wp.completed_jobs_count,
             ep.business_name, ep.description, ep.address AS business_address, ep.rating AS employer_rating,
             ep.reputation_score AS employer_reputation_score, ep.reputation_level AS employer_reputation_level,
             ep.on_time_pay_rate, ep.total_jobs_posted,
             COALESCE(ep.business_photo, u.business_photo) AS employer_business_photo
      FROM users u
      LEFT JOIN worker_profiles wp ON wp.user_id = u.id
      LEFT JOIN employer_profiles ep ON ep.user_id = u.id
      WHERE u.id = $1
    `;
    const result = await pool.query(query, [req.user.id]);
    if (!result.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy thông tin tài khoản.' });
    }
    const user = result.rows[0];
    if (user.is_locked) {
      return res.status(403).json({
        message: `Tài khoản của bạn đã bị khóa bởi Quản trị viên. Lý do: ${user.lock_reason || 'Vi phạm điều khoản sử dụng'}.`
      });
    }

    // Gán các trường uy tín hợp nhất
    const repScore = user.role === 'worker' ? user.worker_reputation_score : user.employer_reputation_score;
    const repLevel = user.role === 'worker' ? user.worker_reputation_level : user.employer_reputation_level;
    const completedCount = Number(user.completed_jobs_count || 0);

    user.reputation_score = repScore !== null ? Number(repScore) : null;
    user.reputation_level = repLevel || (repScore === null ? 'chua_co' : 'yeu');
    user.is_new_user = completedCount < 3;
    user.is_reputation_locked = user.role === 'worker' && user.apply_locked_until && new Date(user.apply_locked_until) > new Date();

    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { 
      businessPhoto,
      skills = '', 
      experience = '', 
      availability = '', 
      businessName = '', 
      description = '' 
    } = req.body;

    // QUY ĐỊNH BẢO MẬT ĐỊNH DANH (Pháp lý CCCD & Uy tín):
    // Sau khi đăng ký thành công, các thông tin định danh:
    // - Ảnh đại diện (áo có cổ)
    // - Ảnh 2 mặt CCCD
    // - Số điện thoại
    // - Tuổi
    // - Họ và tên
    // - Địa chỉ (thường trú / trụ sở)
    // CỐ ĐỊNH HOÀN TOÀN, không được phép chỉnh sửa tự do.
    // Việc duyệt và xác minh thuộc quyền Quản trị viên (Admin).

    // 1. Cập nhật bảng users (chỉ cập nhật ảnh cơ sở/mặt bằng cho NTD nếu có, và updated_at)
    if (req.user.role === 'employer' && businessPhoto !== undefined) {
      await client.query(
        'UPDATE users SET business_photo = $1, updated_at = NOW() WHERE id = $2',
        [String(businessPhoto), req.user.id]
      );
    } else {
      await client.query(
        'UPDATE users SET updated_at = NOW() WHERE id = $1',
        [req.user.id]
      );
    }

    // 2. Cập nhật hồ sơ chuyên môn theo vai trò (KHÔNG sửa họ tên, SĐT, tuổi, CCCD, avatar hay địa chỉ)
    if (req.user.role === 'worker') {
      await client.query(
        `INSERT INTO worker_profiles(user_id, skills, experience, availability)
         VALUES($1, $2, $3, $4)
         ON CONFLICT(user_id) DO UPDATE SET
           skills = EXCLUDED.skills,
           experience = EXCLUDED.experience,
           availability = EXCLUDED.availability`,
        [req.user.id, String(skills).slice(0, 2000), String(experience).slice(0, 4000), String(availability).slice(0, 300)]
      );
    } else if (req.user.role === 'employer') {
      const bName = String(businessName || '').trim().slice(0, 160);
      await client.query(
        `INSERT INTO employer_profiles(user_id, business_name, description, business_photo)
         VALUES($1, $2, $3, $4)
         ON CONFLICT(user_id) DO UPDATE SET
           business_name = COALESCE(NULLIF(EXCLUDED.business_name, ''), employer_profiles.business_name),
           description = EXCLUDED.description,
           business_photo = COALESCE(EXCLUDED.business_photo, employer_profiles.business_photo)`,
        [req.user.id, bName, String(description).slice(0, 4000), businessPhoto ? String(businessPhoto) : null]
      );
    }

    await client.query('COMMIT');
    res.json({ message: 'Cập nhật hồ sơ thành công.' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

export async function getMyApplications(req, res, next) {
  try {
    const query = `
      SELECT a.*, j.title, j.location, j.pay, j.shift, j.status AS job_status,
             j.shift_start_at, j.shift_end_at,
             COALESCE(ep.business_name, u.full_name) AS company,
             u.full_name AS employer_name,
             u.email AS employer_email,
             COALESCE(j.phone, u.phone) AS employer_phone,
             COALESCE(j.phone, u.phone) AS phone,
             u.avatar_url AS employer_avatar,
             u.avatar_url AS employer_portrait,
             u.avatar_url AS employer_photo,
             COALESCE(ep.rating, 5.0) AS employer_rating,
             ep.reputation_score AS employer_reputation_score,
             ep.reputation_level AS employer_reputation_level,
             ep.on_time_pay_rate AS employer_on_time_pay_rate,
             COALESCE(ep.business_photo, u.business_photo) AS business_photo,
             COALESCE(ep.business_photo, u.business_photo) AS employer_business_photo,
             r_from_emp.rating AS employer_rating_for_job,
             r_from_emp.comment AS employer_comment_for_job,
             r_from_emp.created_at AS employer_reviewed_at,
             r_from_me.rating AS my_rating_for_employer,
             r_from_me.comment AS my_comment_for_employer,
             r_from_me.created_at AS my_reviewed_at
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      JOIN users u ON u.id = j.employer_id
      LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
      LEFT JOIN reviews r_from_emp ON r_from_emp.job_id = a.job_id AND r_from_emp.reviewer_id = j.employer_id AND r_from_emp.reviewee_id = a.worker_id
      LEFT JOIN reviews r_from_me ON r_from_me.job_id = a.job_id AND r_from_me.reviewer_id = a.worker_id AND r_from_me.reviewee_id = j.employer_id
      WHERE a.worker_id = $1
      ORDER BY a.created_at DESC
    `;
    const result = await pool.query(query, [req.user.id]);
    res.json({ applications: result.rows });
  } catch (err) {
    next(err);
  }
}

export async function getEmployerJobs(req, res, next) {
  try {
    await processAutoLockExpiredJobs().catch(() => {});

    const query = `
      SELECT j.*, 
             COALESCE(j.phone, u.phone) AS phone,
             COALESCE(ep.business_name, u.full_name) AS company,
             COALESCE(ep.rating, 5.0) AS employer_rating,
             u.is_verified AS employer_verified,
             (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id)::int AS applicant_count,
             (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status = 'accepted')::int AS accepted_count
      FROM jobs j
      JOIN users u ON u.id = j.employer_id
      LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
      WHERE j.employer_id = $1
      ORDER BY j.created_at DESC
    `;
    const result = await pool.query(query, [req.user.id]);
    res.json({ jobs: result.rows });
  } catch (err) {
    next(err);
  }
}

export async function getEmployerApplications(req, res, next) {
  try {
    await processAutoLockExpiredJobs().catch(() => {});

    const query = `
      SELECT a.*, j.title, j.location, j.pay, j.shift, j.status AS job_status,
             j.shift_start_at, j.shift_end_at, j.slots,
             (SELECT COUNT(*)::int FROM applications x WHERE x.job_id = a.job_id AND x.status = 'accepted') AS job_accepted_count,
             (
               SELECT COUNT(*)::int > 0 
               FROM applications a_act
               JOIN jobs j_act ON j_act.id = a_act.job_id
               WHERE a_act.worker_id = a.worker_id 
                 AND a_act.status = 'accepted'
                 AND a_act.id != a.id
             ) AS worker_is_working,
             (
               SELECT COALESCE(ep_act.business_name, u_emp.full_name) || ': ' || j_act.title 
               FROM applications a_act 
               JOIN jobs j_act ON j_act.id = a_act.job_id
               JOIN users u_emp ON u_emp.id = j_act.employer_id
               LEFT JOIN employer_profiles ep_act ON ep_act.user_id = j_act.employer_id
               WHERE a_act.worker_id = a.worker_id 
                 AND a_act.status = 'accepted'
                 AND a_act.id != a.id
               LIMIT 1
             ) AS worker_working_job_info,
             u.full_name, u.email, u.phone, u.age, u.avatar_url, u.is_verified,
             wp.skills, wp.experience, wp.availability, wp.rating AS worker_rating,
             wp.reputation_score AS worker_reputation_score,
             wp.reputation_level AS worker_reputation_level,
             wp.completed_jobs_count AS worker_completed_jobs_count,
             wp.no_show_count AS worker_no_show_count,
             r_from_worker.rating AS worker_rating_for_job,
             r_from_worker.comment AS worker_comment_for_job,
             r_from_worker.created_at AS worker_reviewed_at,
             r_from_me.rating AS my_rating_for_worker,
             r_from_me.comment AS my_comment_for_worker,
             r_from_me.created_at AS my_reviewed_at
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      JOIN users u ON u.id = a.worker_id
      LEFT JOIN worker_profiles wp ON wp.user_id = a.worker_id
      LEFT JOIN reviews r_from_worker ON r_from_worker.job_id = a.job_id AND r_from_worker.reviewer_id = a.worker_id AND r_from_worker.reviewee_id = j.employer_id
      LEFT JOIN reviews r_from_me ON r_from_me.job_id = a.job_id AND r_from_me.reviewer_id = j.employer_id AND r_from_me.reviewee_id = a.worker_id
      WHERE j.employer_id = $1
      ORDER BY a.created_at DESC
    `;
    const result = await pool.query(query, [req.user.id]);
    res.json({ applications: result.rows });
  } catch (err) {
    next(err);
  }
}

export async function getNotifications(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT id, title, body, is_read, created_at FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
      [req.user.id]
    );
    res.json({ notifications: result.rows });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, req.user.id]
    );
    if (!result.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy thông báo.' });
    }
    res.json({ notification: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

export async function requestVerification(req, res, next) {
  try {
    const check = await pool.query('SELECT verification_status FROM users WHERE id = $1', [req.user.id]);
    if (check.rows[0]?.verification_status === 'approved') {
      return res.status(409).json({ message: 'Tài khoản của bạn đã được xác thực.' });
    }

    await pool.query(
      "UPDATE users SET verification_status = 'pending', verification_note = '', is_verified = FALSE, updated_at = NOW() WHERE id = $1",
      [req.user.id]
    );

    await pool.query(
      "INSERT INTO notifications(user_id, title, body) SELECT id, 'Yêu cầu xác thực mới', 'Có người lao động vừa gửi yêu cầu duyệt hồ sơ định danh CCCD.' FROM users WHERE role = 'admin'"
    );

    res.status(202).json({ message: 'Đã gửi yêu cầu xác thực CCCD. Quản trị viên sẽ kiểm tra và phê duyệt.', verificationStatus: 'pending' });
  } catch (err) {
    next(err);
  }
}

/**
 * Lấy chi tiết thông tin và sổ cái điểm uy tín của tài khoản hiện tại
 */
export async function getMyReputation(req, res, next) {
  try {
    const summary = await reputationService.getUserReputationSummary(req.user.id);
    if (!summary) {
      return res.status(404).json({ message: 'Không tìm thấy thông tin uy tín người dùng.' });
    }
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const offset = Number(req.query.offset) || 0;
    const ledger = await reputationService.getUserReputationLedger(req.user.id, limit, offset);

    res.json({ summary, ledger });
  } catch (err) {
    next(err);
  }
}

/**
 * Lấy thông tin huy hiệu và uy tín công khai của một người dùng bất kỳ
 */
export async function getUserReputation(req, res, next) {
  try {
    const { id } = req.params;
    const summary = await reputationService.getUserReputationSummary(id);
    if (!summary) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng này.' });
    }
    // Trả về dữ liệu an toàn cho hồ sơ công khai
    res.json({
      reputation: {
        userId: summary.userId,
        fullName: summary.fullName,
        role: summary.role,
        score: summary.score,
        level: summary.level,
        isNew: summary.isNew,
        attendanceRate90d: summary.attendanceRate90d,
        onTimePayRate: summary.onTimePayRate,
        completedJobsCount: summary.completedJobsCount
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Gửi kháng nghị đối với một dòng trừ điểm uy tín (Hạn trong 7 ngày)
 */
export async function createAppeal(req, res, next) {
  try {
    const { eventId, reason } = req.body;
    if (!eventId || !String(reason || '').trim()) {
      return res.status(400).json({ message: 'Vui lòng cung cấp mã sự kiện trừ điểm và lý do kháng nghị.' });
    }

    // Kiểm tra sự kiện
    const evRes = await pool.query(
      `SELECT * FROM reputation_events WHERE id = $1 AND user_id = $2`,
      [eventId, req.user.id]
    );

    if (!evRes.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy sự kiện biến động điểm này trong hồ sơ của bạn.' });
    }

    const ev = evRes.rows[0];
    if (Number(ev.delta) >= 0) {
      return res.status(400).json({ message: 'Chỉ có thể gửi kháng nghị cho các dòng trừ điểm.' });
    }

    // Kiểm tra thời hạn 7 ngày
    const daysSince = (new Date() - new Date(ev.created_at)) / (1000 * 60 * 60 * 24);
    if (daysSince > 7) {
      return res.status(400).json({ message: 'Đã quá thời hạn 7 ngày kể từ khi bị trừ điểm, không thể tạo kháng nghị.' });
    }

    // Tạo kháng nghị
    const appealRes = await pool.query(
      `INSERT INTO reputation_appeals (event_id, user_id, reason, status)
       VALUES ($1, $2, $3, 'open')
       RETURNING *`,
      [eventId, req.user.id, String(reason).trim().slice(0, 1000)]
    );

    // Thông báo cho Quản trị viên
    await pool.query(
      `INSERT INTO notifications (user_id, title, body)
       SELECT id, 'Có kháng nghị điểm uy tín mới', 'Người dùng ${req.user.fullName || 'Thành viên'} vừa gửi kháng nghị trừ điểm. Vui lòng kiểm tra và xử lý.'
       FROM users WHERE role = 'admin'`
    );

    res.status(201).json({
      appeal: appealRes.rows[0],
      message: 'Đã gửi kháng nghị thành công. Quản trị viên sẽ xem xét và phản hồi trong vòng 3 ngày làm việc.'
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Dòng trừ điểm này đã được gửi kháng nghị trước đó.' });
    }
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    const userId = req.user.id;

    const currPass = String(currentPassword || '').trim();
    const newPass = String(newPassword || '').trim();
    const confPass = confirmPassword !== undefined ? String(confirmPassword).trim() : '';

    if (!currPass) {
      return res.status(400).json({ message: 'Vui lòng nhập mật khẩu hiện tại.' });
    }
    if (!newPass) {
      return res.status(400).json({ message: 'Vui lòng nhập mật khẩu mới.' });
    }
    if (newPass.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
    }
    if (confirmPassword !== undefined && newPass !== confPass) {
      return res.status(400).json({ message: 'Xác nhận mật khẩu mới không khớp.' });
    }
    if (currPass === newPass) {
      return res.status(400).json({ message: 'Mật khẩu mới không được trùng với mật khẩu hiện tại.' });
    }

    const userRes = await pool.query('SELECT id, password_hash, raw_password FROM users WHERE id = $1', [userId]);
    if (!userRes.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy thông tin tài khoản.' });
    }

    const user = userRes.rows[0];
    let isMatch = false;
    if (user.password_hash) {
      isMatch = await bcrypt.compare(currPass, user.password_hash);
    }
    if (!isMatch && user.raw_password && user.raw_password === currPass) {
      isMatch = true;
    }

    if (!isMatch) {
      return res.status(400).json({ message: 'Mật khẩu hiện tại không chính xác.' });
    }

    const hash = await bcrypt.hash(newPass, 10);
    await pool.query(
      `UPDATE users 
       SET password_hash = $1, raw_password = $2, updated_at = NOW() 
       WHERE id = $3`,
      [hash, newPass, userId]
    );

    // Gửi thông báo đến người dùng
    try {
      await pool.query(
        'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
        [userId, 'Đổi mật khẩu thành công', 'Mật khẩu tài khoản ViệcGần của bạn vừa được thay đổi thành công. Nếu không phải bạn thực hiện, vui lòng liên hệ Ban Quản Trị ngay.']
      );
    } catch (notifErr) {
      console.warn('Gửi thông báo đổi mật khẩu:', notifErr.message);
    }

    res.json({ message: 'Đổi mật khẩu tài khoản thành công!' });
  } catch (err) {
    next(err);
  }
}


