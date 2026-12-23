import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import * as reputationService from '../services/reputationService.js';

export async function getAdminOverview(req, res, next) {
  try {
    const [users, jobs, applications, reviews, verifications, reports, stats, categories, locations, rules, appeals, reportCats] = await Promise.all([
      // 1. Tất cả người dùng (kèm chi tiết profile lao động & tuyển dụng và điểm uy tín)
      pool.query(`
        SELECT u.id, u.full_name, u.email, u.role, u.phone, u.age, u.avatar_url, u.id_card_front, u.id_card_back,
               u.is_verified, u.verification_status, u.verification_note, u.is_locked, u.lock_reason, u.raw_password, u.password_hash, u.created_at,
               wp.skills, wp.experience, wp.availability, wp.address AS worker_address, wp.rating AS worker_rating, wp.completed_jobs_count,
               wp.reputation_score AS worker_reputation_score, wp.reputation_level AS worker_reputation_level, wp.no_show_count, wp.apply_locked_until,
               ep.business_name, ep.address AS employer_address, ep.description AS employer_description, ep.rating AS employer_rating, ep.total_jobs_posted,
               ep.reputation_score AS employer_reputation_score, ep.reputation_level AS employer_reputation_level, ep.on_time_pay_rate,
               COALESCE(wp.reputation_score, ep.reputation_score) AS reputation_score,
               COALESCE(wp.reputation_level, ep.reputation_level) AS reputation_level,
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
        SELECT a.id, a.status, a.note, a.created_at, a.cancelled_at, a.cancelled_by, a.no_show_reported_at, a.no_show_response, a.completed_at, a.worker_paid_confirmed_at,
               j.id AS job_id, j.title AS job_title, j.pay, j.shift, j.location, j.shift_start_at, j.shift_end_at,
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
        SELECT r.id, r.rating, r.comment, r.created_at, r.is_visible, r.visible_at,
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
      pool.query(`
        SELECT r.*, u.full_name AS reporter_name, t.full_name AS target_name, j.title AS job_title,
               rc.name_vi AS category_name
        FROM user_reports r 
        JOIN users u ON u.id = r.reporter_id 
        LEFT JOIN users t ON t.id = r.target_user_id 
        LEFT JOIN jobs j ON j.id = r.job_id 
        LEFT JOIN report_categories rc ON rc.code = r.category
        ORDER BY CASE WHEN r.status = 'open' THEN 0 WHEN r.status = 'reviewing' THEN 1 ELSE 2 END, r.created_at DESC LIMIT 100
      `),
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
        (SELECT COUNT(*) FROM user_reports WHERE status IN ('open', 'reviewing'))::int AS active_reports,
        (SELECT COUNT(*) FROM reputation_appeals WHERE status = 'open')::int AS active_appeals,
        (SELECT COUNT(*) FROM users u LEFT JOIN worker_profiles wp ON wp.user_id = u.id LEFT JOIN employer_profiles ep ON ep.user_id = u.id WHERE COALESCE(wp.reputation_level, ep.reputation_level) = 'gioi')::int AS gioi_users,
        (SELECT COUNT(*) FROM users u LEFT JOIN worker_profiles wp ON wp.user_id = u.id LEFT JOIN employer_profiles ep ON ep.user_id = u.id WHERE COALESCE(wp.reputation_level, ep.reputation_level) = 'yeu')::int AS yeu_users`),
      // 8. Danh mục loại việc
      pool.query('SELECT * FROM categories ORDER BY id ASC'),
      // 9. Khu vực hoạt động
      pool.query('SELECT * FROM locations ORDER BY id ASC'),
      // 10. Danh sách quy tắc uy tín
      pool.query('SELECT * FROM reputation_rules ORDER BY code, tier'),
      // 11. Danh sách kháng nghị
      pool.query(`
        SELECT a.*, u.full_name AS user_name, u.email AS user_email, u.role AS user_role,
               e.rule_code, e.rule_tier, e.delta, e.score_before, e.score_after, e.reason AS event_reason, e.created_at AS event_created_at
        FROM reputation_appeals a
        JOIN users u ON u.id = a.user_id
        JOIN reputation_events e ON e.id = a.event_id
        ORDER BY CASE WHEN a.status = 'open' THEN 0 ELSE 1 END, a.created_at DESC
      `),
      // 12. Danh mục khiếu nại chuẩn
      pool.query('SELECT * FROM report_categories ORDER BY code ASC')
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
      locations: locations.rows,
      reputationRules: rules.rows,
      reputationAppeals: appeals.rows,
      reportCategories: reportCats.rows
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
       RETURNING id, full_name, email, role, verification_status, is_verified`,
      [status, String(note).slice(0, 500), status === 'approved', id]
    );

    if (!u.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
    }

    // Cấp điểm khởi đầu BR-REP-16 (80 điểm) khi duyệt CCCD thành công
    if (status === 'approved') {
      try {
        await reputationService.applyReputation({
          userId: Number(id),
          ruleCode: 'BR-REP-16',
          ruleTier: 'verified',
          refType: 'user',
          refId: Number(id),
          reason: 'Admin duyệt định danh CCCD',
          createdBy: req.user.id,
          client
        });
      } catch (repErr) {
        console.warn('Lưu ý cấp điểm CCCD:', repErr.message);
      }
    }

    const message = status === 'approved' 
      ? 'Tài khoản của bạn đã được quản trị viên duyệt định danh CCCD thành công. Bạn được cấp 80 điểm uy tín khởi đầu (mức Giỏi).' 
      : `Yêu cầu xác thực của bạn chưa được thông qua.${note ? ' Lý do: ' + note : ''}`;

    await client.query(
      'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
      [id, 'Kết quả xác thực tài khoản', message]
    );

    await client.query('COMMIT');
    res.json({ user: u.rows[0], message: 'Cập nhật trạng thái duyệt thành công và cấp điểm uy tín khởi đầu.' });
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
    let { targetUserId = null, jobId = null, applicationId = null, category, description, evidenceUrl = null } = req.body;

    const trimmedCat = String(category || '').trim();
    const trimmedDesc = String(description || '').trim();

    if (!trimmedCat || !trimmedDesc) {
      return res.status(400).json({ message: 'Vui lòng chọn lý do và nhập mô tả chi tiết sự việc.' });
    }

    if (!jobId) {
      return res.status(400).json({ message: 'Khiếu nại chỉ có thể thực hiện trong phạm vi một công việc cụ thể đã tuyển dụng/làm việc cùng nhau.' });
    }

    const currentUserId = req.user.id;
    const currentUserRole = req.user.role;
    let resolvedApplicationId = applicationId;
    let resolvedTargetUserId = targetUserId;
    let targetContact = '';

    if (currentUserRole === 'worker') {
      // Worker chỉ có thể khiếu nại NTD của công việc mà Worker đã được nhận hoặc đã hoàn thành ca
      const appQuery = `
        SELECT a.id AS application_id, a.status, j.id AS job_id, j.title AS job_title, j.employer_id,
               u.full_name AS employer_name, u.phone AS employer_phone, u.email AS employer_email
        FROM applications a
        JOIN jobs j ON j.id = a.job_id
        JOIN users u ON u.id = j.employer_id
        WHERE a.job_id = $1 AND a.worker_id = $2
        ORDER BY a.created_at DESC
        LIMIT 1
      `;
      const appRes = await pool.query(appQuery, [jobId, currentUserId]);
      if (appRes.rowCount === 0 || !['accepted', 'completed', 'no_show'].includes(appRes.rows[0].status)) {
        return res.status(403).json({
          message: 'Bạn chỉ có thể khiếu nại nhà tuyển dụng của ca làm việc mà bạn đã được nhận vào làm hoặc đã hoàn thành ca.'
        });
      }
      const matched = appRes.rows[0];
      resolvedTargetUserId = matched.employer_id;
      resolvedApplicationId = matched.application_id;
      targetContact = matched.employer_phone || matched.employer_email || matched.employer_name;
    } else if (currentUserRole === 'employer') {
      // Employer chỉ có thể khiếu nại Worker đã được nhận hoặc đã hoàn thành trong việc mà Employer này đăng
      if (!resolvedTargetUserId) {
        return res.status(400).json({ message: 'Vui lòng chỉ định người lao động cần khiếu nại trong ca làm việc này.' });
      }
      const appQuery = `
        SELECT a.id AS application_id, a.status, j.id AS job_id, j.title AS job_title,
               u.full_name AS worker_name, u.phone AS worker_phone, u.email AS worker_email
        FROM applications a
        JOIN jobs j ON j.id = a.job_id
        JOIN users u ON u.id = a.worker_id
        WHERE a.job_id = $1 AND j.employer_id = $2 AND a.worker_id = $3
        ORDER BY a.created_at DESC
        LIMIT 1
      `;
      const appRes = await pool.query(appQuery, [jobId, currentUserId, resolvedTargetUserId]);
      if (appRes.rowCount === 0 || !['accepted', 'completed', 'no_show'].includes(appRes.rows[0].status)) {
        return res.status(403).json({
          message: 'Bạn chỉ có thể khiếu nại người lao động đã được bạn tuyển dụng / nhận vào làm trong công việc này.'
        });
      }
      const matched = appRes.rows[0];
      resolvedApplicationId = matched.application_id;
      targetContact = matched.worker_phone || matched.worker_email || matched.worker_name;
    } else {
      return res.status(403).json({ message: 'Chỉ Người lao động và Nhà tuyển dụng đã làm việc cùng nhau mới có quyền gửi khiếu nại.' });
    }

    // Kiểm tra xem đã có khiếu nại đang chờ xử lý giữa hai bên cho công việc này chưa (chống spam)
    const existingCheck = await pool.query(
      `SELECT id FROM user_reports 
       WHERE reporter_id = $1 AND target_user_id = $2 AND job_id = $3 AND status IN ('open', 'reviewing')`,
      [currentUserId, resolvedTargetUserId, jobId]
    );
    if (existingCheck.rowCount > 0) {
      return res.status(400).json({
        message: 'Bạn đã có một khiếu nại đang được xử lý cho ca làm việc này. Vui lòng chờ phản hồi từ Ban Quản trị.'
      });
    }

    const result = await pool.query(
      `INSERT INTO user_reports(reporter_id, target_user_id, target_contact, job_id, application_id, category, description, evidence_url, status)
       VALUES($1, $2, $3, $4, $5, $6, $7, $8, 'open')
       RETURNING *`,
      [
        currentUserId,
        resolvedTargetUserId,
        targetContact || null,
        jobId,
        resolvedApplicationId || null,
        trimmedCat,
        trimmedDesc.slice(0, 5000),
        evidenceUrl ? String(evidenceUrl) : null
      ]
    );

    // Gửi thông báo cho Ban Quản trị
    const adminCheck = await pool.query("SELECT id FROM users WHERE role = 'admin' LIMIT 5");
    for (const a of adminCheck.rows) {
      await pool.query(
        "INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)",
        [a.id, 'Khiếu nại ca làm việc mới', `${req.user.full_name || 'Người dùng'} đã gửi khiếu nại về công việc #${jobId}: "${trimmedCat}".`]
      );
    }

    res.status(201).json({
      report: result.rows[0],
      message: 'Đã gửi khiếu nại ca làm việc thành công. Ban Quản trị sẽ đối chiếu và sớm đưa ra phán quyết.'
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
             t.email AS target_email,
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
             t.email AS target_email,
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
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;
    const {
      status,
      adminNote = '',
      resolution = null,
      penaltyRuleCode = null,
      penaltyRuleTier = null
    } = req.body;

    if (!['open', 'reviewing', 'resolved', 'dismissed'].includes(status)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Trạng thái xử lý báo cáo không hợp lệ.' });
    }

    const note = String(adminNote || '').trim().slice(0, 1000);

    const reportCheck = await client.query('SELECT * FROM user_reports WHERE id = $1 FOR UPDATE', [id]);
    if (!reportCheck.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy báo cáo khiếu nại.' });
    }
    const report = reportCheck.rows[0];

    // Cập nhật khiếu nại
    const result = await client.query(
      `UPDATE user_reports 
       SET status = $1, admin_note = $2, resolution = $3, penalty_rule_code = $4, penalty_rule_tier = $5, updated_at = NOW() 
       WHERE id = $6 RETURNING *`,
      [status, note, resolution, penaltyRuleCode, penaltyRuleTier, id]
    );
    const updatedReport = result.rows[0];

    // XỬ LÝ PHÁN QUYẾT VÀ PHẠT UY TÍN
    if (status === 'resolved' && resolution === 'confirmed') {
      if (report.category === 'no_show_dispute' && report.application_id) {
        // Phán quyết xác nhận Worker vắng mặt thật
        await client.query(
          `UPDATE applications SET status = 'no_show', updated_at = NOW() WHERE id = $1`,
          [report.application_id]
        );

        if (penaltyRuleCode && report.target_user_id) {
          await reputationService.applyReputation({
            userId: report.target_user_id,
            ruleCode: penaltyRuleCode,
            ruleTier: penaltyRuleTier || 'first',
            refType: 'report',
            refId: report.id,
            reason: `Phán quyết tranh chấp vắng mặt: Bùng ca (${note || 'Xác nhận vi phạm'})`,
            createdBy: req.user.id,
            client
          });
        }
      } else if (penaltyRuleCode && report.target_user_id) {
        // Lấy tên công việc nếu có
        let jobTitleText = '';
        if (report.job_id) {
          const jobRes = await client.query('SELECT title FROM jobs WHERE id = $1', [report.job_id]);
          if (jobRes.rowCount > 0) jobTitleText = ` (ca "${jobRes.rows[0].title}")`;
        }

        // Áp dụng phạt theo quy tắc điểm uy tín
        await reputationService.applyReputation({
          userId: report.target_user_id,
          ruleCode: penaltyRuleCode,
          ruleTier: penaltyRuleTier || 'default',
          refType: 'report',
          refId: report.id,
          reason: `Admin phán quyết khiếu nại #${report.id}${jobTitleText}: ${note || 'Vi phạm thỏa thuận làm việc'}`,
          createdBy: req.user.id,
          client
        });

        // Gửi thông báo đến người bị trừ điểm
        await client.query(
          `INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)`,
          [
            report.target_user_id,
            'Thông báo trừ điểm uy tín do vi phạm khiếu nại',
            `Bạn đã bị trừ điểm uy tín theo phán quyết của Ban quản trị${jobTitleText}. Lý do xử lý: ${note || 'Vi phạm thỏa thuận làm việc'}.`
          ]
        );
      }
    } else if (status === 'resolved' && resolution === 'rejected') {
      if (report.category === 'no_show_dispute' && report.application_id) {
        // Worker đúng, NTD báo vắng mặt sai
        await client.query(
          `UPDATE applications SET status = 'completed', completed_at = NOW(), updated_at = NOW() WHERE id = $1`,
          [report.application_id]
        );

        // Phạt NTD: BR-REP-12 / default (-10 điểm)
        const appRes = await client.query(`
          SELECT a.worker_id, j.employer_id, j.title 
          FROM applications a 
          JOIN jobs j ON j.id = a.job_id 
          WHERE a.id = $1
        `, [report.application_id]);

        if (appRes.rowCount > 0) {
          const appData = appRes.rows[0];
          // Phạt NTD
          await reputationService.applyReputation({
            userId: appData.employer_id,
            ruleCode: 'BR-REP-12',
            ruleTier: 'default',
            refType: 'report',
            refId: report.id,
            reason: `Báo vắng mặt sai cho ca "${appData.title}" (Admin phán quyết)`,
            createdBy: req.user.id,
            client
          });

          // Trả công bằng cho Worker: cộng điểm hoàn thành ca BR-REP-01 (+2)
          await reputationService.applyReputation({
            userId: appData.worker_id,
            ruleCode: 'BR-REP-01',
            ruleTier: 'default',
            refType: 'application',
            refId: report.application_id,
            reason: `Phán quyết khiếu nại thành công ca "${appData.title}"`,
            createdBy: req.user.id,
            client
          });
        }
      }
    }

    // Gửi thông báo đến người gửi khiếu nại
    const statusMap = {
      resolved: 'đã được Ban quản trị đưa ra phán quyết giải quyết',
      dismissed: 'đã được xem xét và bác bỏ',
      reviewing: 'đang được Ban quản trị tiếp nhận điều tra',
      open: 'đang chờ giải quyết'
    };
    const statusText = statusMap[status] || 'đã được cập nhật';
    await client.query(
      `INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)`,
      [
        report.reporter_id,
        'Cập nhật tiến độ xử lý khiếu nại',
        `Khiếu nại của bạn về "${report.category}" ${statusText}.${note ? ` Ghi chú từ BQT: ${note}` : ''}`
      ]
    );

    await client.query('COMMIT');
    res.json({ report: updatedReport, message: 'Đã cập nhật trạng thái phán quyết khiếu nại thành công.' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

/**
 * Quản lý quy tắc uy tín (Admin Rules API)
 */
export async function getReputationRules(req, res, next) {
  try {
    const result = await pool.query('SELECT * FROM reputation_rules ORDER BY code, tier');
    res.json({ rules: result.rows });
  } catch (err) {
    next(err);
  }
}

export async function updateReputationRule(req, res, next) {
  try {
    const { code, tier } = req.params;
    const { delta, isActive, name } = req.body;

    const updates = [];
    const values = [code, tier];
    let idx = 3;

    if (delta !== undefined) {
      updates.push(`delta = $${idx++}`);
      values.push(Number(delta));
    }
    if (isActive !== undefined) {
      updates.push(`is_active = $${idx++}`);
      values.push(Boolean(isActive));
    }
    if (name) {
      updates.push(`name = $${idx++}`);
      values.push(String(name).trim());
    }

    if (!updates.length) {
      return res.status(400).json({ message: 'Không có dữ liệu thay đổi.' });
    }

    const query = `
      UPDATE reputation_rules 
      SET ${updates.join(', ')} 
      WHERE code = $1 AND tier = $2 
      RETURNING *
    `;
    const result = await pool.query(query, values);

    if (!result.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy quy tắc này.' });
    }

    res.json({ rule: result.rows[0], message: 'Cập nhật quy tắc uy tín thành công.' });
  } catch (err) {
    next(err);
  }
}

/**
 * Quản lý kháng nghị (Admin Appeals API)
 */
export async function getReputationAppeals(req, res, next) {
  try {
    const result = await pool.query(`
      SELECT a.*, u.full_name AS user_name, u.email AS user_email, u.role AS user_role,
             e.rule_code, e.rule_tier, e.delta, e.score_before, e.score_after, e.reason AS event_reason, e.created_at AS event_created_at
      FROM reputation_appeals a
      JOIN users u ON u.id = a.user_id
      JOIN reputation_events e ON e.id = a.event_id
      ORDER BY CASE WHEN a.status = 'open' THEN 0 ELSE 1 END, a.created_at DESC
    `);
    res.json({ appeals: result.rows });
  } catch (err) {
    next(err);
  }
}

export async function resolveReputationAppeal(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;
    const { status, adminNote = '' } = req.body;

    if (!['accepted', 'rejected'].includes(status)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Trạng thái giải quyết phải là "accepted" hoặc "rejected".' });
    }

    const appealCheck = await client.query('SELECT * FROM reputation_appeals WHERE id = $1 FOR UPDATE', [id]);
    if (!appealCheck.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy kháng nghị.' });
    }

    const appeal = appealCheck.rows[0];
    if (appeal.status !== 'open') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: `Kháng nghị này đã được xử lý trước đó (${appeal.status}).` });
    }

    const note = String(adminNote || '').trim() || (status === 'accepted' ? 'Chấp thuận kháng nghị' : 'Bác bỏ kháng nghị');

    // 1. Cập nhật trạng thái kháng nghị
    const updated = await client.query(
      `UPDATE reputation_appeals 
       SET status = $1, admin_note = $2, resolved_at = NOW() 
       WHERE id = $3 RETURNING *`,
      [status, note, id]
    );

    // 2. Nếu chấp thuận (accepted): Tự động đảo dấu dòng trừ điểm (reputation_reverse / BR-REP-17)
    if (status === 'accepted') {
      await reputationService.reverseReputation({
        eventId: appeal.event_id,
        adminId: req.user.id,
        reason: `Chấp thuận kháng nghị #${id}: ${note}`,
        client
      });
    } else {
      // Bác bỏ: gửi thông báo giải thích
      await client.query(
        `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
        [
          appeal.user_id,
          'Kết quả xử lý kháng nghị điểm uy tín',
          `Kháng nghị của bạn đã được xem xét và không được chấp thuận. Lý do từ Quản trị viên: ${note}`
        ]
      );
    }

    await client.query('COMMIT');
    res.json({
      appeal: updated.rows[0],
      message: status === 'accepted'
        ? 'Đã chấp thuận kháng nghị và tự động hoàn trả điểm uy tín (BR-REP-17)!'
        : 'Đã bác bỏ kháng nghị.'
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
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

