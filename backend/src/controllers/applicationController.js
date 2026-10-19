import { pool } from '../config/db.js';

/**
 * Ứng tuyển vào công việc
 * Quy tắc:
 * 1. Người lao động chưa hoàn thành ca làm hiện tại (đang có đơn 'accepted') sẽ KHÔNG ĐƯỢC ứng tuyển việc mới.
 * 2. Tin tuyển dụng đã nhận đủ số lượng người (status != 'open' hoặc accepted_count >= slots) sẽ bị KHÓA.
 * 3. Yêu cầu tài khoản đã gửi định danh CCCD.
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
      `SELECT id, status, slots, title, employer_id,
              (SELECT COUNT(*) FROM applications WHERE job_id = jobs.id AND status = 'accepted')::int AS accepted_count
       FROM jobs WHERE id = $1 FOR UPDATE`,
      [id]
    );

    if (!jobResult.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy công việc.' });
    }

    const job = jobResult.rows[0];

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
 * Cập nhật trạng thái đơn ứng tuyển (Nhà tuyển dụng / Người lao động)
 * - Khi status = 'accepted': Kiểm tra slot, nếu đủ thì khóa tin và từ chối các đơn pending còn lại
 * - Khi status = 'completed': Nhà tuyển dụng ấn Hoàn thành ca làm cho ứng viên -> Tăng completed_jobs_count, mở khóa cho worker nhận việc mới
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
      SELECT a.*, j.employer_id, j.title AS job_title, j.slots,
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

    if (isWorker && status !== 'cancelled') {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'Người lao động chỉ có quyền hủy đơn ứng tuyển đang chờ.' });
    }

    // 1. Khi duyệt ứng viên ('accepted')
    if (status === 'accepted') {
      // Kiểm tra người lao động này có đang nhận ca làm khác chưa xong không
      const workerActiveCheck = await client.query(
        `SELECT a.id, j.title FROM applications a 
         JOIN jobs j ON j.id = a.job_id 
         WHERE a.worker_id = $1 AND a.status = 'accepted' AND a.id != $2 LIMIT 1`,
        [currentApp.worker_id, id]
      );
      if (workerActiveCheck.rowCount > 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: `Ứng viên này hiện đang nhận một ca làm khác ("${workerActiveCheck.rows[0].title}") chưa hoàn thành. Không thể duyệt nhận vào ca làm mới.`
        });
      }

      // Kiểm tra xem ca làm đã đủ số lượng chưa
      if (currentApp.accepted_count >= currentApp.slots) {
        await client.query('ROLLBACK');
        return res.status(409).json({ message: 'Ca làm này đã nhận đủ số lượng người đăng ký.' });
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
      'UPDATE applications SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, id]
    );

    // HẬU XỬ LÝ THEO TRẠNG THÁI:
    if (status === 'accepted') {
      const countCheck = await client.query(
        "SELECT COUNT(*)::int AS c FROM applications WHERE job_id = $1 AND status = 'accepted'",
        [currentApp.job_id]
      );
      const newAcceptedCount = countCheck.rows[0].c;

      // NẾU ĐÃ ĐỦ SỐ LƯỢNG NGƯỜI NHẬN: TỰ ĐỘNG KHÓA TIN
      if (newAcceptedCount >= currentApp.slots) {
        await client.query(
          "UPDATE jobs SET status = 'filled', updated_at = NOW() WHERE id = $1 AND status = 'open'",
          [currentApp.job_id]
        );

        // Tự động từ chối và thông báo các đơn 'pending' còn lại của ca này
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

        // Báo cho Nhà tuyển dụng biết tin đã khóa
        await client.query(
          'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
          [currentApp.employer_id, 'Tin tuyển dụng đã khóa', `Ca làm “${currentApp.job_title}” đã nhận đủ ${newAcceptedCount}/${currentApp.slots} người và đã được tự động khóa.`]
        );
      }

      // Thông báo cho Worker được nhận việc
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

      // 2. Kiểm tra nếu tất cả ứng viên đã nhận đều hoàn thành thì chuyển job thành 'completed'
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

      // 3. Thông báo cho người lao động: Đã hoàn thành và được mở khóa nhận việc mới
      await client.query(
        'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
        [currentApp.worker_id, 'Ca làm đã hoàn tất!', `Nhà tuyển dụng đã xác nhận bạn hoàn thành ca làm “${currentApp.job_title}”. Bạn hiện đã có thể nhận các công việc mới và gửi đánh giá.`]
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
