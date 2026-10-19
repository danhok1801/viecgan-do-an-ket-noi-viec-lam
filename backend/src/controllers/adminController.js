import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';

export async function getAdminOverview(req, res, next) {
  try {
    const [users, jobs, applications, reviews, verifications, reports, stats, categories, locations] = await Promise.all([
      // 1. Tất cả người dùng (kèm chi tiết profile lao động & tuyển dụng)
      pool.query(`
        SELECT u.id, u.full_name, u.email, u.role, u.phone, u.age, u.avatar_url, u.id_card_front, u.id_card_back,
               u.is_verified, u.verification_status, u.verification_note, u.is_locked, u.lock_reason, u.raw_password, u.password_hash, u.created_at,
               wp.skills, wp.experience, wp.availability, wp.address AS worker_address, wp.rating AS worker_rating, wp.completed_jobs_count,
               ep.business_name, ep.address AS employer_address, ep.description AS employer_description, ep.rating AS employer_rating, ep.total_jobs_posted,
               (SELECT COUNT(*) FROM applications WHERE worker_id = u.id)::int AS total_applied,
               (SELECT COUNT(*) FROM jobs WHERE employer_id = u.id)::int AS total_posted
        FROM users u
        LEFT JOIN worker_profiles wp ON wp.user_id = u.id
        LEFT JOIN employer_profiles ep ON ep.user_id = u.id
        ORDER BY u.id ASC
      `),
      // 2. Tất cả việc làm trên toàn hệ thống
      pool.query(`
        SELECT j.*, u.full_name AS employer_name, u.phone AS employer_phone, u.email AS employer_email,
               (SELECT COUNT(*) FROM applications WHERE job_id = j.id)::int AS application_count
        FROM jobs j 
        JOIN users u ON u.id = j.employer_id 
        ORDER BY j.created_at DESC
      `),
      // 3. Toàn bộ đơn ứng tuyển trên sàn
      pool.query(`
        SELECT a.id, a.status, a.note, a.created_at,
               j.id AS job_id, j.title AS job_title, j.pay, j.shift, j.location,
               w.id AS worker_id, w.full_name AS worker_name, w.phone AS worker_phone, w.email AS worker_email,
               e.id AS employer_id, e.full_name AS employer_name, e.phone AS employer_phone
        FROM applications a
        JOIN jobs j ON j.id = a.job_id
        JOIN users w ON w.id = a.worker_id
        JOIN users e ON e.id = j.employer_id
        ORDER BY a.created_at DESC
        LIMIT 200
      `),
      // 4. Toàn bộ đánh giá 2 chiều
      pool.query(`
        SELECT r.id, r.rating, r.comment, r.created_at,
               j.title AS job_title,
               u1.full_name AS reviewer_name, u1.role AS reviewer_role,
               u2.full_name AS reviewee_name, u2.role AS reviewee_role
        FROM reviews r
        JOIN jobs j ON j.id = r.job_id
        JOIN users u1 ON u1.id = r.reviewer_id
        JOIN users u2 ON u2.id = r.reviewee_id
        ORDER BY r.created_at DESC
        LIMIT 100
      `),
      // 5. Danh sách yêu cầu xác thực CCCD (Không bao gồm tài khoản Quản trị viên)
      pool.query(`
        SELECT u.id, u.full_name, u.email, u.phone, u.age, u.avatar_url, 
               u.id_card_front, u.id_card_back, u.role, 
               u.verification_status, u.verification_status AS status, 
               u.verification_note, u.created_at,
               ep.business_name, COALESCE(ep.business_photo, u.business_photo) AS business_photo
        FROM users u
        LEFT JOIN employer_profiles ep ON ep.user_id = u.id
        WHERE u.role <> 'admin'
          AND (u.verification_status IN ('pending', 'rejected', 'approved') OR u.id_card_front IS NOT NULL)
        ORDER BY CASE WHEN u.verification_status = 'pending' THEN 0 WHEN u.verification_status = 'rejected' THEN 1 ELSE 2 END, u.created_at DESC
      `),
      // 6. Danh sách khiếu nại & báo cáo
      pool.query(`SELECT r.*, u.full_name AS reporter_name, t.full_name AS target_name, j.title AS job_title 
                  FROM user_reports r 
                  JOIN users u ON u.id = r.reporter_id 
                  LEFT JOIN users t ON t.id = r.target_user_id 
                  LEFT JOIN jobs j ON j.id = r.job_id 
                  ORDER BY CASE WHEN r.status = 'open' THEN 0 WHEN r.status = 'reviewing' THEN 1 ELSE 2 END, r.created_at DESC LIMIT 100`),
      // 7. Thống kê toàn cảnh cho Super Admin
      pool.query(`SELECT 
        (SELECT COUNT(*) FROM users WHERE role <> 'admin')::int AS users,
        (SELECT COUNT(*) FROM users WHERE role = 'worker')::int AS workers,
        (SELECT COUNT(*) FROM users WHERE role = 'employer')::int AS employers,
        (SELECT COUNT(*) FROM jobs WHERE status = 'open')::int AS open_jobs,
        (SELECT COUNT(*) FROM jobs)::int AS total_jobs,
        (SELECT COUNT(*) FROM applications)::int AS total_applications,
        (SELECT COUNT(*) FROM applications WHERE status = 'completed')::int AS completed_shifts,
        (SELECT COUNT(*) FROM users WHERE role <> 'admin' AND verification_status = 'pending')::int AS pending_verifications,
        (SELECT COUNT(*) FROM user_reports WHERE status IN ('open', 'reviewing'))::int AS active_reports`),
      // 8. Danh mục loại việc
      pool.query('SELECT * FROM categories ORDER BY id ASC'),
      // 9. Khu vực hoạt động
      pool.query('SELECT * FROM locations ORDER BY id ASC')
    ]);

    res.json({
      users: users.rows,
      jobs: jobs.rows,
      applications: applications.rows,
      reviews: reviews.rows,
      verifications: verifications.rows,
      reports: reports.rows,
      stats: stats.rows[0],
      categories: categories.rows,
      locations: locations.rows
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyUser(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;
    const { status, note = '' } = req.body;

    if (!['approved', 'rejected', 'pending'].includes(status)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Trạng thái xác thực không hợp lệ.' });
    }

    const checkAdmin = await client.query('SELECT role FROM users WHERE id = $1', [id]);
    if (!checkAdmin.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy người dùng này.' });
    }
    if (checkAdmin.rows[0].role === 'admin') {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'Tài khoản Quản trị viên không nằm trong diện duyệt CCCD.' });
    }

    const u = await client.query(
      `UPDATE users 
       SET verification_status = $1, 
           verification_note = $2, 
           is_verified = $3,
           updated_at = NOW() 
       WHERE id = $4 
       RETURNING id, full_name, email, verification_status, is_verified`,
      [status, String(note).slice(0, 500), status === 'approved', id]
    );

    if (!u.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy người lao động.' });
    }

    const message = status === 'approved' 
      ? 'Tài khoản của bạn đã được quản trị viên duyệt định danh CCCD thành công.' 
      : `Yêu cầu xác thực của bạn chưa được thông qua.${note ? ' Lý do: ' + note : ''}`;

    await client.query(
      'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
      [id, 'Kết quả xác thực tài khoản', message]
    );

    await client.query('COMMIT');
    res.json({ user: u.rows[0], message: 'Cập nhật trạng thái duyệt thành công.' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

export async function moderateJob(req, res, next) {
  try {
    const { id } = req.params;
    const { status, reason = '' } = req.body;

    if (!['open', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Chỉ có thể mở lại hoặc ẩn tin tuyển dụng.' });
    }

    const checkJob = await pool.query('SELECT id, title, status, employer_id FROM jobs WHERE id = $1', [id]);
    if (!checkJob.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy tin tuyển dụng.' });
    }

    if (checkJob.rows[0].status === 'completed') {
      return res.status(400).json({ message: 'Tin tuyển dụng đã hoàn thành, không thể ẩn tin được nữa.' });
    }

    const hiddenReason = status === 'cancelled' ? (String(reason || '').trim() || 'Vi phạm chính sách nội dung việc làm') : '';

    const result = await pool.query(
      'UPDATE jobs SET status = $1, hidden_reason = $2, updated_at = NOW() WHERE id = $3 AND status <> $4 RETURNING id, title, status, hidden_reason, employer_id',
      [status, hiddenReason, id, 'completed']
    );

    if (!result.rowCount) {
      return res.status(400).json({ message: 'Tin tuyển dụng đã hoàn thành, không thể ẩn tin được nữa.' });
    }

    const job = result.rows[0];
    const notifTitle = status === 'cancelled' ? 'Tin tuyển dụng đã bị ẩn bởi Quản trị viên' : 'Tin tuyển dụng được mở lại';
    const notifBody = status === 'cancelled'
      ? `Tin tuyển dụng “${job.title}” đã bị Quản trị viên ẩn. Lý do: ${hiddenReason}. Vui lòng liên hệ ban quản trị nếu cần giải đáp.`
      : `Tin tuyển dụng “${job.title}” đã được Quản trị viên mở lại và đang hiển thị công khai.`;

    await pool.query(
      'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
      [job.employer_id, notifTitle, notifBody]
    );

    res.json({ job, message: status === 'cancelled' ? 'Đã ẩn tin tuyển dụng và gửi lý do cho nhà tuyển dụng.' : 'Đã mở lại tin tuyển dụng thành công.' });
  } catch (err) {
    next(err);
  }
}

export async function toggleUserLock(req, res, next) {
  try {
    const { id } = req.params;
    const { isLocked, reason = '' } = req.body;

    const targetCheck = await pool.query('SELECT role FROM users WHERE id = $1', [id]);
    if (!targetCheck.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng này.' });
    }
    if (targetCheck.rows[0].role === 'admin') {
      return res.status(403).json({ message: 'Không thể khóa tài khoản Quản trị viên tối cao.' });
    }

    const lockBool = Boolean(isLocked);
    const lockReason = lockBool ? (String(reason || '').trim() || 'Vi phạm chính sách và điều khoản nền tảng') : '';

    const result = await pool.query(
      `UPDATE users 
       SET is_locked = $1, lock_reason = $2, updated_at = NOW() 
       WHERE id = $3 
       RETURNING id, full_name, email, role, is_locked, lock_reason`,
      [lockBool, lockReason, id]
    );

    const targetUser = result.rows[0];

    // Gửi thông báo đến tài khoản
    await pool.query(
      'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
      [
        targetUser.id,
        lockBool ? 'Tài khoản của bạn đã bị tạm khóa' : 'Tài khoản của bạn đã được mở khóa',
        lockBool
          ? `Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên. Lý do: ${lockReason}. Vui lòng liên hệ hỗ trợ để được giải đáp.`
          : 'Tài khoản của bạn đã được Quản trị viên mở khóa. Bạn có thể đăng nhập và tiếp tục sử dụng hệ thống bình thường.'
      ]
    );

    res.json({
      message: lockBool 
        ? `Đã khóa tài khoản người dùng ${targetUser.full_name} thành công.` 
        : `Đã mở khóa tài khoản người dùng ${targetUser.full_name} thành công.`,
      user: targetUser
    });
  } catch (err) {
    next(err);
  }
}

export async function createReport(req, res, next) {
  try {
    let { targetUserId = null, jobId = null, category, description, evidenceUrl = null } = req.body;

    const trimmedCat = String(category || '').trim();
    const trimmedDesc = String(description || '').trim();

    if (!trimmedCat || !trimmedDesc) {
      return res.status(400).json({ message: 'Vui lòng chọn phân loại và mô tả chi tiết sự cố khiếu nại.' });
    }

    // Nếu người khiếu nại là người lao động và chỉ có jobId, tự động tra cứu employer_id
    if (jobId && !targetUserId) {
      const jobCheck = await pool.query('SELECT employer_id FROM jobs WHERE id = $1', [jobId]);
      if (jobCheck.rowCount) {
        targetUserId = jobCheck.rows[0].employer_id;
      }
    }

    const result = await pool.query(
      `INSERT INTO user_reports(reporter_id, target_user_id, job_id, category, description, evidence_url, status)
       VALUES($1, $2, $3, $4, $5, $6, 'open')
       RETURNING *`,
      [req.user.id, targetUserId, jobId, trimmedCat, trimmedDesc.slice(0, 3000), evidenceUrl ? String(evidenceUrl).slice(0, 1000) : null]
    );

    // Gửi thông báo cho Ban Quản trị
    const adminCheck = await pool.query("SELECT id FROM users WHERE role = 'admin' LIMIT 5");
    for (const a of adminCheck.rows) {
      await pool.query(
        "INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)",
        [a.id, 'Khiếu nại người dùng mới', `${req.user.full_name || 'Người dùng'} đã gửi báo cáo khiếu nại về: "${trimmedCat}".`]
      );
    }

    res.status(201).json({
      report: result.rows[0],
      message: 'Đã gửi báo cáo khiếu nại thành công. Ban quản trị sẽ sớm xác minh và phản hồi.'
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyReports(req, res, next) {
  try {
    const result = await pool.query(`
      SELECT r.*,
             u.full_name AS reporter_name,
             u.role AS reporter_role,
             t.full_name AS target_name,
             t.role AS target_role,
             t.phone AS target_phone,
             t.avatar_url AS target_avatar,
             j.title AS job_title
      FROM user_reports r
      JOIN users u ON u.id = r.reporter_id
      LEFT JOIN users t ON t.id = r.target_user_id
      LEFT JOIN jobs j ON j.id = r.job_id
      WHERE r.reporter_id = $1
      ORDER BY r.created_at DESC
    `, [req.user.id]);
    res.json({ reports: result.rows });
  } catch (err) {
    next(err);
  }
}

export async function getAllReports(req, res, next) {
  try {
    const result = await pool.query(`
      SELECT r.*,
             u.full_name AS reporter_name,
             u.role AS reporter_role,
             u.phone AS reporter_phone,
             u.avatar_url AS reporter_avatar,
             t.full_name AS target_name,
             t.role AS target_role,
             t.phone AS target_phone,
             t.avatar_url AS target_avatar,
             j.title AS job_title
      FROM user_reports r
      JOIN users u ON u.id = r.reporter_id
      LEFT JOIN users t ON t.id = r.target_user_id
      LEFT JOIN jobs j ON j.id = r.job_id
      ORDER BY CASE WHEN r.status = 'open' THEN 0 WHEN r.status = 'reviewing' THEN 1 ELSE 2 END, r.created_at DESC
    `);
    res.json({ reports: result.rows });
  } catch (err) {
    next(err);
  }
}

export async function updateReportStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, adminNote = '' } = req.body;

    if (!['open', 'reviewing', 'resolved', 'dismissed'].includes(status)) {
      return res.status(400).json({ message: 'Trạng thái xử lý báo cáo không hợp lệ.' });
    }

    const note = String(adminNote || '').trim().slice(0, 1000);

    const result = await pool.query(
      'UPDATE user_reports SET status = $1, admin_note = $2, updated_at = NOW() WHERE id = $3 RETURNING *',
      [status, note, id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy báo cáo khiếu nại.' });
    }

    const report = result.rows[0];

    // Gửi thông báo đến người gửi khiếu nại để cập nhật kết quả
    const statusMap = {
      resolved: 'đã được giải quyết thành công',
      dismissed: 'đã được xem xét và bác bỏ',
      reviewing: 'đang được ban quản trị tiếp nhận giải quyết',
      open: 'đang chờ giải quyết'
    };
    const statusText = statusMap[status] || 'đã được cập nhật';
    await pool.query(
      `INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)`,
      [
        report.reporter_id,
        'Cập nhật tiến độ xử lý khiếu nại',
        `Khiếu nại của bạn về "${report.category}" ${statusText}.${note ? ` Ghi chú từ BQT: ${note}` : ''}`
      ]
    );

    res.json({ report, message: 'Đã cập nhật trạng thái xử lý khiếu nại và gửi thông báo cho người dùng.' });
  } catch (err) {
    next(err);
  }
}

export async function getUserDetails(req, res, next) {
  try {
    const { id } = req.params;
    const userRes = await pool.query(`
      SELECT u.id, u.full_name, u.email, u.role, u.phone, u.age, u.avatar_url, u.id_card_front, u.id_card_back,
             u.is_verified, u.verification_status, u.verification_note, u.is_locked, u.lock_reason, u.raw_password, u.password_hash, u.created_at,
             wp.skills, wp.experience, wp.availability, wp.address AS worker_address, wp.rating AS worker_rating, wp.completed_jobs_count,
             ep.business_name, ep.address AS employer_address, ep.description AS employer_description, ep.rating AS employer_rating, ep.total_jobs_posted
      FROM users u
      LEFT JOIN worker_profiles wp ON wp.user_id = u.id
      LEFT JOIN employer_profiles ep ON ep.user_id = u.id
      WHERE u.id = $1
    `, [id]);

    if (!userRes.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng này.' });
    }

    const targetUser = userRes.rows[0];

    // Lấy lịch sử ứng tuyển nếu là worker
    let applications = [];
    if (targetUser.role === 'worker') {
      const appsRes = await pool.query(`
        SELECT a.id, a.status, a.note, a.created_at,
               j.id AS job_id, j.title AS job_title, j.pay, j.shift, j.location,
               e.id AS employer_id, e.full_name AS employer_name, e.phone AS employer_phone
        FROM applications a
        JOIN jobs j ON j.id = a.job_id
        JOIN users e ON e.id = j.employer_id
        WHERE a.worker_id = $1
        ORDER BY a.created_at DESC
      `, [id]);
      applications = appsRes.rows;
    }

    // Lấy danh sách việc làm đã đăng nếu là employer
    let postedJobs = [];
    if (targetUser.role === 'employer') {
      const jobsRes = await pool.query(`
        SELECT j.*,
               (SELECT COUNT(*) FROM applications WHERE job_id = j.id)::int AS applicant_count
        FROM jobs j
        WHERE j.employer_id = $1
        ORDER BY j.created_at DESC
      `, [id]);
      postedJobs = jobsRes.rows;
    }

    // Lấy đánh giá đã nhận
    const reviewsRes = await pool.query(`
      SELECT r.*, u.full_name AS reviewer_name, u.role AS reviewer_role, j.title AS job_title
      FROM reviews r
      JOIN users u ON u.id = r.reviewer_id
      JOIN jobs j ON j.id = r.job_id
      WHERE r.reviewee_id = $1
      ORDER BY r.created_at DESC
    `, [id]);

    res.json({
      user: targetUser,
      applications,
      postedJobs,
      reviews: reviewsRes.rows
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUserPassword(req, res, next) {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có tối thiểu 6 ký tự.' });
    }

    const hash = await bcrypt.hash(String(password), 10);

    const result = await pool.query(
      `UPDATE users 
       SET password_hash = $1, raw_password = $2, updated_at = NOW() 
       WHERE id = $3 
       RETURNING id, full_name, email, role, raw_password`,
      [hash, String(password), id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng này.' });
    }

    res.json({
      message: `Đã đổi mật khẩu cho người dùng ${result.rows[0].full_name} thành công.`,
      user: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
}

