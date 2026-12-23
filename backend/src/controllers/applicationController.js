import { pool } from '../config/db.js';
import * as reputationService from '../services/reputationService.js';

/**
 * Ứng tuyển vào công việc
 * Quy tắc:
 * 1. Người lao động chưa hoàn thành ca làm hiện tại (đang có đơn 'accepted') sẽ KHÔNG ĐƯỢC ứng tuyển việc mới.
 * 2. Tin tuyển dụng đã nhận đủ số lượng người (status != 'open' hoặc accepted_count >= slots) sẽ bị KHÓA.
 * 3. Yêu cầu tài khoản đã gửi định danh CCCD.
 * 4. Quy tắc Uy tín: Khóa ứng tuyển nếu đang trong thời hạn phạt (mức Yếu), tối đa 3 đơn chờ cho mức Khá.
 */
export async function applyJob(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;

    // 1. Kiểm tra xem người lao động có đang có ca làm nào dở dang (đã nhận 'accepted' nhưng chưa 'completed')
    const activeAppCheck = await client.query(
      `SELECT a.id, j.title, j.shift, COALESCE(ep.business_name, u.full_name) AS company
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN users u ON u.id = j.employer_id
       LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
       WHERE a.worker_id = $1 AND a.status = 'accepted'
       LIMIT 1`,
      [req.user.id]
    );

    if (activeAppCheck.rowCount > 0) {
      const activeJob = activeAppCheck.rows[0];
      await client.query('ROLLBACK');
      return res.status(400).json({
        message: `Bạn đang có ca làm việc "${activeJob.title}" (${activeJob.company || 'Đang làm'}) chưa hoàn thành. Theo quy định, bạn cần hoàn thành ca làm hiện tại và được nhà tuyển dụng xác nhận trước khi nhận việc khác.`
      });
    }

    // 2. Kiểm tra thông tin công việc và số lượng slot tuyển
    const jobResult = await client.query(
      `SELECT id, status, slots, title, employer_id, shift_start_at,
              (SELECT COUNT(*) FROM applications WHERE job_id = jobs.id AND status = 'accepted')::int AS accepted_count
       FROM jobs WHERE id = $1 FOR UPDATE`,
      [id]
    );

    if (!jobResult.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy công việc.' });
    }

    const job = jobResult.rows[0];

    // Khóa tin nếu ca làm đã bắt đầu (shift_start_at <= NOW())
    if (job.shift_start_at && new Date(job.shift_start_at) <= new Date()) {
      const startTimeStr = new Date(job.shift_start_at).toLocaleTimeString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      await client.query(
        "UPDATE jobs SET status = 'cancelled', hidden_reason = $1, updated_at = NOW() WHERE id = $2 AND status = 'open'",
        [`Ca làm đã bắt đầu lúc ${startTimeStr} - Hệ thống tự động khóa tin`, id]
      );
      await client.query('COMMIT');
      return res.status(400).json({
        message: `Ca làm việc này đã đến hoặc quá thời gian bắt đầu (${startTimeStr}) nên hệ thống đã tự động khóa nhận đơn ứng tuyển.`
      });
    }

    // Khóa tin nếu đã đủ người hoặc status không phải open
    if (job.status !== 'open' || job.accepted_count >= job.slots) {
      if (job.status === 'open' && job.accepted_count >= job.slots) {
        await client.query("UPDATE jobs SET status = 'filled', updated_at = NOW() WHERE id = $1", [id]);
      }
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'Ca làm việc này đã đủ số lượng người nhận và đã được khóa.' });
    }

    // 3. Kiểm tra định danh CCCD của người lao động
    const userResult = await client.query('SELECT is_verified, verification_status FROM users WHERE id = $1', [req.user.id]);
    const user = userResult.rows[0];

    if (!user.is_verified && user.verification_status !== 'approved') {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'Bạn cần gửi yêu cầu xác thực tài khoản CCCD trước khi ứng tuyển.' });
    }

    // 3.1. Kiểm tra quy định Uy tín: Khóa ứng tuyển khi mức Yếu
    const workerProfileRes = await client.query(
      `SELECT reputation_score, reputation_level, apply_locked_until FROM worker_profiles WHERE user_id = $1`,
      [req.user.id]
    );
    const wp = workerProfileRes.rows[0];
    if (wp?.apply_locked_until && new Date(wp.apply_locked_until) > new Date()) {
      const unlockDate = new Date(wp.apply_locked_until).toLocaleDateString('vi-VN');
      await client.query('ROLLBACK');
      return res.status(403).json({
        message: `Tài khoản của bạn đang bị tạm khóa ứng tuyển do điểm uy tín ở mức Yếu đến ngày ${unlockDate}. Vui lòng chờ mở khóa.`
      });
    }

    // Kiểm tra giới hạn 3 đơn chờ cho mức Khá (kha_max_pending_applications)
    if (wp?.reputation_level === 'kha') {
      const pendingCountRes = await client.query(
        `SELECT COUNT(*)::int AS count FROM applications WHERE worker_id = $1 AND status = 'pending'`,
        [req.user.id]
      );
      if ((pendingCountRes.rows[0]?.count || 0) >= 3) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: 'Theo quy chế uy tín mức Khá, bạn chỉ được có tối đa 3 đơn ứng tuyển đang chờ cùng lúc.'
        });
      }
    }

    // 4. Tạo đơn ứng tuyển ở trạng thái 'pending'
    const appResult = await client.query(
      'INSERT INTO applications(job_id, worker_id, status) VALUES($1, $2, $3) RETURNING *',
      [id, req.user.id, 'pending']
    );

    // Gửi thông báo đến nhà tuyển dụng
    await client.query(
      'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
      [job.employer_id, 'Có ứng viên mới!', `Ứng viên ${req.user.fullName || 'Người lao động'} vừa gửi đơn ứng tuyển vào ca “${job.title}”.`]
    );

    await client.query('COMMIT');
    res.status(201).json({ application: appResult.rows[0], message: 'Đã gửi đơn ứng tuyển thành công.' });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Bạn đã nộp đơn ứng tuyển cho công việc này rồi.' });
    }
    next(err);
  } finally {
    client.release();
  }
}

/**
 * Cập nhật trạng thái đơn ứng tuyển (Nhà tuyển dụng / Quản trị viên)
 * - 'accepted': Duyệt nhận ứng viên
 * - 'completed': Hoàn thành ca -> Cộng điểm BR-REP-01 (worker), BR-REP-07 (employer)
 * - 'rejected': Từ chối đơn
 */
export async function updateApplicationStatus(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;
    const { status } = req.body;

    const allowed = ['pending', 'accepted', 'rejected', 'cancelled', 'completed', 'no_show'];
    if (!allowed.includes(status)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Trạng thái đơn không hợp lệ.' });
    }

    const appQuery = `
      SELECT a.*, j.employer_id, j.title AS job_title, j.slots, j.shift_start_at, j.shift_end_at,
             (SELECT COUNT(*) FROM applications x WHERE x.job_id = a.job_id AND x.status = 'accepted')::int AS accepted_count
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      WHERE a.id = $1 FOR UPDATE
    `;
    const appResult = await client.query(appQuery, [id]);

    if (!appResult.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy đơn ứng tuyển.' });
    }

    const currentApp = appResult.rows[0];
    const isEmployer = req.user.role === 'employer' && currentApp.employer_id === req.user.id;
    const isWorker = req.user.role === 'worker' && currentApp.worker_id === req.user.id;

    if (!isEmployer && !isWorker && req.user.role !== 'admin') {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'Bạn không có quyền thay đổi trạng thái đơn này.' });
    }

    // 1. Khi duyệt ứng viên ('accepted')
    if (status === 'accepted') {
      if (currentApp.shift_start_at && new Date(currentApp.shift_start_at) <= new Date()) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: 'Ca làm việc này đã đến hoặc quá thời gian bắt đầu, hệ thống đã khóa và không thể nhận thêm ứng viên mới.'
        });
      }
      if (currentApp.accepted_count >= currentApp.slots) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          message: `Ca làm này đã nhận đủ số lượng người đăng ký (${currentApp.slots}/${currentApp.slots} người). Không thể nhận thêm ứng viên.`
        });
      }
    }

    // 2. Khi nhà tuyển dụng xác nhận hoàn thành ('completed')
    if (status === 'completed') {
      if (currentApp.status !== 'accepted') {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: 'Chỉ có thể xác nhận hoàn thành cho ứng viên đã được nhận việc.' });
      }
    }

    // Cập nhật trạng thái của đơn
    const updated = await client.query(
      `UPDATE applications 
       SET status = $1::varchar, 
           completed_at = CASE WHEN $1::varchar = 'completed' THEN NOW() ELSE completed_at END,
           updated_at = NOW() 
       WHERE id = $2 RETURNING *`,
      [status, id]
    );

    // HẬU XỬ LÝ THEO TRẠNG THÁI:
    if (status === 'accepted') {
      const countCheck = await client.query(
        "SELECT COUNT(*)::int AS c FROM applications WHERE job_id = $1 AND status = 'accepted'",
        [currentApp.job_id]
      );
      const newAcceptedCount = countCheck.rows[0].c;

      if (newAcceptedCount >= currentApp.slots) {
        await client.query(
          "UPDATE jobs SET status = 'filled', updated_at = NOW() WHERE id = $1 AND status = 'open'",
          [currentApp.job_id]
        );

        const pendingOthers = await client.query(
          "SELECT worker_id FROM applications WHERE job_id = $1 AND status = 'pending'",
          [currentApp.job_id]
        );

        if (pendingOthers.rowCount > 0) {
          await client.query(
            "UPDATE applications SET status = 'rejected', note = 'Ca làm đã tuyển đủ người', updated_at = NOW() WHERE job_id = $1 AND status = 'pending'",
            [currentApp.job_id]
          );

          for (const po of pendingOthers.rows) {
            await client.query(
              'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
              [po.worker_id, 'Ca làm đã đủ người', `Ca làm “${currentApp.job_title}” đã tuyển đủ người nhận và đã khóa tin. Cảm ơn bạn đã quan tâm!`]
            );
          }
        }

        await client.query(
          'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
          [currentApp.employer_id, 'Tin tuyển dụng đã khóa', `Ca làm “${currentApp.job_title}” đã nhận đủ ${newAcceptedCount}/${currentApp.slots} người và đã được tự động khóa.`]
        );
      }

      await client.query(
        'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
        [currentApp.worker_id, 'Chúc mừng! Đơn đã được duyệt', `Bạn đã được nhận vào ca làm “${currentApp.job_title}”. Hãy kiểm tra giờ giấc và địa điểm nhé.`]
      );
    } else if (status === 'completed') {
      // 1. Tăng số việc hoàn thành cho Worker
      await client.query(
        'UPDATE worker_profiles SET completed_jobs_count = completed_jobs_count + 1 WHERE user_id = $1',
        [currentApp.worker_id]
      );

      // 2. Điểm uy tín: Kiểm tra cặp đối tác (BR-REP-15)
      const canAwardPoints = await reputationService.checkPairLimit(currentApp.worker_id, currentApp.employer_id, client);
      if (canAwardPoints) {
        // Worker: BR-REP-01 (+2)
        await reputationService.applyReputation({
          userId: currentApp.worker_id,
          ruleCode: 'BR-REP-01',
          ruleTier: 'default',
          refType: 'application',
          refId: currentApp.id,
          reason: `Hoàn thành ca "${currentApp.job_title}"`,
          client
        });

        // Employer: BR-REP-07 (+2)
        await reputationService.applyReputation({
          userId: currentApp.employer_id,
          ruleCode: 'BR-REP-07',
          ruleTier: 'default',
          refType: 'application',
          refId: currentApp.id,
          reason: `Xác nhận hoàn thành ca đúng hạn ("${currentApp.job_title}")`,
          client
        });
      }

      // 3. Kiểm tra đóng job nếu toàn bộ slot đã xong
      const remainingAccepted = await client.query(
        "SELECT COUNT(*)::int AS c FROM applications WHERE job_id = $1 AND status = 'accepted'",
        [currentApp.job_id]
      );
      if (remainingAccepted.rows[0].c === 0) {
        await client.query(
          "UPDATE jobs SET status = 'completed', updated_at = NOW() WHERE id = $1",
          [currentApp.job_id]
        );
      }

      // 4. Thông báo cho người lao động
      await client.query(
        'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
        [currentApp.worker_id, 'Ca làm đã hoàn tất!', `Nhà tuyển dụng đã xác nhận bạn hoàn thành ca làm “${currentApp.job_title}”. Bạn được cộng điểm uy tín và có thể xác nhận tiền công hoặc đánh giá đối tác.`]
      );
    } else if (status === 'rejected') {
      await client.query(
        'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
        [currentApp.worker_id, 'Thông báo ứng tuyển', `Rất tiếc, đơn ứng tuyển ca “${currentApp.job_title}” chưa phù hợp tại thời điểm này.`]
      );
    }

    await client.query('COMMIT');
    res.json({
      application: updated.rows[0],
      message: status === 'completed'
        ? 'Đã xác nhận hoàn thành ca làm cho ứng viên!'
        : status === 'accepted'
        ? 'Đã duyệt nhận ứng viên vào ca làm!'
        : 'Cập nhật trạng thái đơn thành công.'
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

/**
 * Hủy đơn ứng tuyển / Hủy ca làm việc (Có tính điểm uy tín và hỗ trợ xem trước mức trừ)
 * Query hoặc Body: { preview: true } để xem trước mức trừ điểm mà không hủy thật
 */
export async function cancelApplication(req, res, next) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const isPreview = req.query.preview === 'true' || req.body.preview === true;
    const reason = String(req.body.reason || '').trim();

    const appQuery = `
      SELECT a.*, j.employer_id, j.title AS job_title, j.shift_start_at, j.shift_end_at, j.status AS job_status
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      WHERE a.id = $1
    `;
    const appResult = await client.query(appQuery, [id]);
    if (!appResult.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy đơn ứng tuyển.' });
    }

    const app = appResult.rows[0];
    const isWorker = req.user.role === 'worker' && app.worker_id === req.user.id;
    const isEmployer = req.user.role === 'employer' && app.employer_id === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isWorker && !isEmployer && !isAdmin) {
      return res.status(403).json({ message: 'Bạn không có quyền hủy đơn này.' });
    }

    const cancellingRole = isWorker ? 'worker' : (isEmployer ? 'employer' : 'system');

    // Nếu đơn đang 'pending', hủy không bị trừ điểm
    if (app.status === 'pending') {
      if (isPreview) {
        return res.json({
          preview: true,
          delta: 0,
          hoursRemaining: null,
          message: 'Đơn đang chờ duyệt: Hủy tự do, không bị trừ điểm uy tín.'
        });
      }

      await client.query('BEGIN');
      await client.query(
        `UPDATE applications SET status = 'cancelled', cancelled_at = NOW(), cancelled_by = $1, note = $2, updated_at = NOW() WHERE id = $3`,
        [cancellingRole, reason || 'Người nộp đơn tự hủy', id]
      );
      await client.query('COMMIT');
      return res.json({ message: 'Đã hủy đơn ứng tuyển thành công.' });
    }

    // Nếu đơn đã 'accepted' (ca làm đã được chốt), tính toán phạt uy tín theo mốc giờ
    if (app.status !== 'accepted') {
      return res.status(400).json({ message: `Không thể hủy đơn ở trạng thái "${app.status}".` });
    }

    const penalty = reputationService.calculateCancellationPenalty(app.shift_start_at, cancellingRole);

    if (isPreview) {
      return res.json({
        preview: true,
        delta: penalty.delta,
        ruleCode: penalty.ruleCode,
        ruleTier: penalty.ruleTier,
        hoursRemaining: penalty.hoursRemaining ? Math.round(penalty.hoursRemaining * 10) / 10 : null,
        message: penalty.message
      });
    }

    // Thực hiện hủy thật trong Transaction
    await client.query('BEGIN');

    // 1. Cập nhật đơn
    await client.query(
      `UPDATE applications 
       SET status = 'cancelled', cancelled_at = NOW(), cancelled_by = $1, note = $2, updated_at = NOW() 
       WHERE id = $3`,
      [cancellingRole, reason || 'Hủy sau khi đã nhận việc', id]
    );

    // 2. Áp dụng trừ điểm uy tín nếu có delta khác 0
    if (penalty.delta !== 0) {
      const reasonText = isWorker
        ? `Hủy ca "${app.job_title}" khi còn ${penalty.hoursRemaining ? Math.round(penalty.hoursRemaining * 10) / 10 : 'ít'} giờ`
        : `Hủy ca đã nhận người "${app.job_title}"`;

      await reputationService.applyReputation({
        userId: isWorker ? app.worker_id : app.employer_id,
        ruleCode: penalty.ruleCode,
        ruleTier: penalty.ruleTier,
        refType: 'application',
        refId: app.id,
        reason: reasonText,
        client
      });
    }

    // 3. Nếu worker hủy ca và job đang 'filled', mở lại tin thành 'open'
    if (isWorker && app.job_status === 'filled') {
      await client.query(`UPDATE jobs SET status = 'open', updated_at = NOW() WHERE id = $1`, [app.job_id]);
    }

    // 4. Gửi thông báo đối tác
    const targetUserId = isWorker ? app.employer_id : app.worker_id;
    const notifTitle = isWorker ? 'Ứng viên đã hủy ca làm' : 'Nhà tuyển dụng đã hủy ca làm';
    const notifBody = `${req.user.fullName || 'Đối tác'} đã hủy ca “${app.job_title}”. Lý do: ${reason || 'Không có'}.`;

    await client.query(
      'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
      [targetUserId, notifTitle, notifBody]
    );

    await client.query('COMMIT');
    res.json({
      message: `Đã hủy ca thành công. ${penalty.delta < 0 ? `Điểm uy tín bị trừ ${Math.abs(penalty.delta)} điểm.` : 'Không bị trừ điểm.'}`,
      penalty
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

/**
 * Nhà tuyển dụng báo vắng mặt (No-show)
 * Điều kiện: Sau giờ bắt đầu ca 30 phút, trong vòng 12 giờ
 */
export async function reportNoShow(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;
    const reason = String(req.body.reason || '').trim();

    const appRes = await client.query(
      `SELECT a.*, j.employer_id, j.title AS job_title, j.shift_start_at
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE a.id = $1 FOR UPDATE`,
      [id]
    );

    if (!appRes.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy đơn ứng tuyển.' });
    }

    const app = appRes.rows[0];
    if (req.user.role !== 'employer' || app.employer_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'Chỉ nhà tuyển dụng của ca làm này mới được báo vắng mặt.' });
    }

    if (app.status !== 'accepted') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: `Chỉ báo vắng mặt được cho ca đã nhận việc ('accepted'). Trạng thái hiện tại: ${app.status}` });
    }

    // Kiểm tra khung giờ: Sau giờ ca bắt đầu + 30 phút, và trong 12 giờ
    if (app.shift_start_at) {
      const now = new Date();
      const startTime = new Date(app.shift_start_at);
      const graceTime = new Date(startTime.getTime() + 30 * 60 * 1000);
      const expireTime = new Date(startTime.getTime() + 12 * 60 * 60 * 1000);

      if (now < graceTime) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: 'Theo quy định, bạn chỉ có thể báo vắng mặt sau giờ bắt đầu ca tối thiểu 30 phút để tạo điều kiện cho ứng viên kịp đến.'
        });
      }
      if (now > expireTime) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: 'Đã quá thời hạn 12 giờ kể từ khi bắt đầu ca, không thể gửi báo vắng mặt thông thường. Vui lòng gửi khiếu nại để Admin xử lý.'
        });
      }
    }

    // Cập nhật trạng thái application thành 'no_show_pending'
    await client.query(
      `UPDATE applications 
       SET status = 'no_show_pending', no_show_reported_at = NOW(), note = $1, updated_at = NOW() 
       WHERE id = $2`,
      [reason ? `Báo vắng mặt: ${reason}` : 'Nhà tuyển dụng báo không đến nhận ca', id]
    );

    // Gửi thông báo khẩn cho Worker
    await client.query(
      `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
      [
        app.worker_id,
        'Yêu cầu giải trình vắng mặt ca làm việc ⚠️',
        `Nhà tuyển dụng đã báo bạn không đến làm ca “${app.job_title}”. Bạn có 24 giờ để phản hồi (Đồng ý hoặc Khiếu nại). Sau 24 giờ không phản hồi sẽ tự động bị phạt điểm bùng ca.`
      ]
    );

    await client.query('COMMIT');
    res.json({
      message: 'Đã gửi báo vắng mặt thành công. Người lao động có 24 giờ để phản hồi hoặc giải trình.'
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

/**
 * Người lao động phản hồi báo vắng mặt (agree | dispute)
 */
export async function respondNoShow(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;
    const { response, reason = '' } = req.body;

    if (!['agree', 'dispute'].includes(response)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Phản hồi phải là "agree" (Đồng ý) hoặc "dispute" (Khiếu nại/Phản đối).' });
    }

    const appRes = await client.query(
      `SELECT a.*, j.employer_id, j.title AS job_title
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE a.id = $1 FOR UPDATE`,
      [id]
    );

    if (!appRes.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy đơn ứng tuyển.' });
    }

    const app = appRes.rows[0];
    if (req.user.role !== 'worker' || app.worker_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'Bạn không có quyền phản hồi đơn này.' });
    }

    if (app.status !== 'no_show_pending') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Đơn này không ở trạng thái chờ phản hồi vắng mặt.' });
    }

    if (response === 'agree') {
      // Worker đồng ý vắng mặt -> chuyển sang no_show
      await client.query(
        `UPDATE applications 
         SET status = 'no_show', no_show_response = 'agree', updated_at = NOW() 
         WHERE id = $1`,
        [id]
      );

      // Kiểm tra lần đầu hay lặp lại trong 30 ngày
      const priorRes = await client.query(
        `SELECT COUNT(*)::int AS c FROM reputation_events WHERE user_id = $1 AND rule_code = 'BR-REP-04' AND created_at > NOW() - INTERVAL '30 days'`,
        [app.worker_id]
      );
      const isRepeat = (priorRes.rows[0]?.c || 0) > 0;
      const tier = isRepeat ? 'repeat' : 'first';

      await reputationService.applyReputation({
        userId: app.worker_id,
        ruleCode: 'BR-REP-04',
        ruleTier: tier,
        refType: 'application',
        refId: app.id,
        reason: `Xác nhận vắng mặt ca "${app.job_title}"`,
        client
      });

      await client.query(
        `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
        [
          app.employer_id,
          'Ứng viên đã xác nhận vắng mặt',
          `Ứng viên đã xác nhận vắng mặt ca “${app.job_title}”. Hệ thống đã ghi nhận trạng thái bùng ca.`
        ]
      );

      await client.query('COMMIT');
      return res.json({ message: 'Đã xác nhận trạng thái vắng mặt ca làm.' });
    } else {
      // Worker khiếu nại (dispute) -> giữ no_show_pending, tự động tạo khiếu nại user_reports
      await client.query(
        `UPDATE applications 
         SET no_show_response = 'dispute', updated_at = NOW() 
         WHERE id = $1`,
        [id]
      );

      const reportDesc = String(reason || '').trim() || 'Người lao động khẳng định có đến làm hoặc có lý do chính đáng.';

      const repRes = await client.query(
        `INSERT INTO user_reports (reporter_id, target_user_id, job_id, application_id, category, description, status)
         VALUES ($1, $2, $3, $4, 'no_show_dispute', $5, 'open')
         RETURNING id`,
        [app.worker_id, app.employer_id, app.job_id, app.id, reportDesc]
      );

      // Thông báo Admin
      await client.query(
        `INSERT INTO notifications (user_id, title, body)
         SELECT id, 'Tranh chấp vắng mặt cần phán quyết', 'Người lao động đã khiếu nại yêu cầu báo vắng mặt cho ca "${app.job_title}". Vui lòng xem xét phán quyết.'
         FROM users WHERE role = 'admin'`
      );

      // Thông báo NTD
      await client.query(
        `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
        [
          app.employer_id,
          'Ứng viên đã khiếu nại báo vắng mặt',
          `Ứng viên không đồng ý với yêu cầu báo vắng mặt ca "${app.job_title}". Khiếu nại #${repRes.rows[0].id} đã được chuyển tới Ban quản trị.`
        ]
      );

      await client.query('COMMIT');
      return res.json({
        message: 'Đã gửi khiếu nại tranh chấp vắng mặt. Ban quản trị sẽ đối chiếu và đưa ra phán quyết.'
      });
    }
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

/**
 * Người lao động xác nhận đã nhận tiền công (Worker payment confirmation)
 * Điều kiện: Ca làm đã hoàn thành ('completed')
 * Thưởng cho NTD: BR-REP-08 (on_time: +2)
 */
export async function confirmPayment(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;

    const appRes = await client.query(
      `SELECT a.*, j.employer_id, j.title AS job_title
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE a.id = $1 FOR UPDATE`,
      [id]
    );

    if (!appRes.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy đơn ứng tuyển.' });
    }

    const app = appRes.rows[0];
    if (req.user.role !== 'worker' || app.worker_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'Chỉ người lao động của ca này mới được xác nhận nhận tiền công.' });
    }

    if (app.status !== 'completed') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Chỉ có thể xác nhận tiền công sau khi ca làm đã hoàn tất.' });
    }

    if (app.worker_paid_confirmed_at) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Bạn đã xác nhận nhận tiền công cho ca này rồi.' });
    }

    // Ghi nhận thời gian xác nhận
    await client.query(
      `UPDATE applications SET worker_paid_confirmed_at = NOW(), updated_at = NOW() WHERE id = $1`,
      [id]
    );

    // Cộng điểm cho NTD: BR-REP-08 / on_time (+2)
    await reputationService.applyReputation({
      userId: app.employer_id,
      ruleCode: 'BR-REP-08',
      ruleTier: 'on_time',
      refType: 'application',
      refId: app.id,
      reason: `Worker xác nhận đã nhận tiền công đúng hạn ("${app.job_title}")`,
      client
    });

    // Cập nhật lại tỷ lệ trả công đúng hạn của NTD
    const rateRes = await client.query(`
      SELECT 
        COUNT(*) FILTER (WHERE worker_paid_confirmed_at IS NOT NULL)::int AS paid_count,
        COUNT(*)::int AS total_completed
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      WHERE j.employer_id = $1 AND a.status = 'completed'
    `, [app.employer_id]);

    const total = rateRes.rows[0]?.total_completed || 0;
    const paid = rateRes.rows[0]?.paid_count || 0;
    const rate = total > 0 ? Math.round((paid / total) * 100) : 100;

    await client.query(`UPDATE employer_profiles SET on_time_pay_rate = $1 WHERE user_id = $2`, [rate, app.employer_id]);

    await client.query(
      `INSERT INTO notifications (user_id, title, body) VALUES ($1, $2, $3)`,
      [
        app.employer_id,
        'Đối tác xác nhận đã nhận tiền công 💸',
        `Người lao động vừa xác nhận đã nhận đủ tiền công ca "${app.job_title}". Bạn được cộng 2 điểm uy tín trả công đúng hạn.`
      ]
    );

    await client.query('COMMIT');
    res.json({ message: 'Cảm ơn bạn đã xác nhận đã nhận đủ tiền công!' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}
