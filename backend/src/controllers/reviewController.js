import { pool } from '../config/db.js';
import * as reputationService from '../services/reputationService.js';

export async function createReview(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { jobId, rating, comment = '', revieweeId: inputRevieweeId } = req.body;
    const numRating = Number(rating);

    if (!jobId || !Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Vui lòng chọn số sao đánh giá hợp lệ từ 1 đến 5 sao.' });
    }

    // Lấy thông tin job
    const jobRes = await client.query('SELECT id, employer_id, status, title FROM jobs WHERE id = $1', [jobId]);
    if (!jobRes.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy công việc này.' });
    }
    const job = jobRes.rows[0];

    let targetRevieweeId = null;

    if (req.user.id === job.employer_id) {
      // Nhà tuyển dụng đánh giá người lao động
      if (!inputRevieweeId) {
        const appRes = await client.query(
          "SELECT worker_id FROM applications WHERE job_id = $1 AND status IN ('completed', 'accepted') LIMIT 1",
          [jobId]
        );
        if (!appRes.rowCount) {
          await client.query('ROLLBACK');
          return res.status(400).json({ message: 'Chưa có người lao động nào hoàn thành công việc để đánh giá.' });
        }
        targetRevieweeId = appRes.rows[0].worker_id;
      } else {
        const appRes = await client.query(
          "SELECT worker_id FROM applications WHERE job_id = $1 AND worker_id = $2 AND status IN ('completed', 'accepted')",
          [jobId, inputRevieweeId]
        );
        if (!appRes.rowCount) {
          await client.query('ROLLBACK');
          return res.status(400).json({ message: 'Người lao động này chưa hoàn thành ca làm của công việc này.' });
        }
        targetRevieweeId = Number(inputRevieweeId);
      }
    } else {
      // Người lao động đánh giá nhà tuyển dụng
      const appRes = await client.query(
        "SELECT id, status FROM applications WHERE job_id = $1 AND worker_id = $2 AND status IN ('completed', 'accepted')",
        [jobId, req.user.id]
      );
      if (!appRes.rowCount) {
        await client.query('ROLLBACK');
        return res.status(403).json({ message: 'Bạn chỉ có thể đánh giá sau khi ca làm đã hoàn tất thành công.' });
      }
      targetRevieweeId = job.employer_id;
    }

    if (req.user.id === targetRevieweeId) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Bạn không thể tự đánh giá chính mình.' });
    }

    // 1. Kiểm tra xem đối tác đã gửi đánh giá cho mình trước đó chưa (Cơ chế Blind Review hai chiều)
    const counterpartCheck = await client.query(
      `SELECT id, rating, reviewer_id, reviewee_id 
       FROM reviews 
       WHERE job_id = $1 AND reviewer_id = $2 AND reviewee_id = $3
       FOR UPDATE`,
      [jobId, targetRevieweeId, req.user.id]
    );

    const counterpartExists = counterpartCheck.rowCount > 0;
    const isVisibleNow = counterpartExists; // Cả 2 cùng xong thì mở khóa cùng lúc

    // 2. Lưu đánh giá hiện tại
    const result = await client.query(
      `INSERT INTO reviews(job_id, reviewer_id, reviewee_id, rating, comment, is_visible, visible_at)
       VALUES($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        jobId,
        req.user.id,
        targetRevieweeId,
        numRating,
        String(comment).slice(0, 2000),
        isVisibleNow,
        isVisibleNow ? new Date() : null
      ]
    );
    const newReview = result.rows[0];

    // 3. Nếu đã đủ 2 chiều: Mở khóa đánh giá của đối tác và tính điểm uy tín BR-REP-02 cho cả 2 bên
    if (isVisibleNow) {
      const counterpart = counterpartCheck.rows[0];
      await client.query(
        `UPDATE reviews SET is_visible = TRUE, visible_at = NOW() WHERE id = $1`,
        [counterpart.id]
      );

      // Điểm uy tín cho targetRevieweeId từ newReview
      await reputationService.applyReputation({
        userId: targetRevieweeId,
        ruleCode: 'BR-REP-02',
        ruleTier: String(numRating),
        refType: 'review',
        refId: newReview.id,
        reason: `Nhận đánh giá ${numRating} sao từ đối tác cho ca "${job.title}"`,
        client
      });

      // Điểm uy tín cho req.user.id từ counterpart
      await reputationService.applyReputation({
        userId: req.user.id,
        ruleCode: 'BR-REP-02',
        ruleTier: String(counterpart.rating),
        refType: 'review',
        refId: counterpart.id,
        reason: `Nhận đánh giá ${counterpart.rating} sao từ đối tác cho ca "${job.title}"`,
        client
      });

      // Cập nhật lại sao trung bình cho cả 2
      for (const uid of [targetRevieweeId, req.user.id]) {
        const avgQuery = await client.query(
          'SELECT ROUND(AVG(rating)::numeric, 1) AS avg_rate, COUNT(*)::int AS count FROM reviews WHERE reviewee_id = $1 AND is_visible = TRUE',
          [uid]
        );
        const avg = avgQuery.rows[0]?.avg_rate || 5.0;
        const total = avgQuery.rows[0]?.count || 0;
        await client.query('UPDATE worker_profiles SET rating = $1, total_reviews = $2 WHERE user_id = $3', [avg, total, uid]);
        await client.query('UPDATE employer_profiles SET rating = $1, total_reviews = $2 WHERE user_id = $3', [avg, total, uid]);
      }

      // Thông báo cho cả hai bên
      await client.query(
        'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
        [
          targetRevieweeId,
          'Đánh giá hai chiều đã được công khai 🎉',
          `Cả bạn và đối tác đều đã hoàn thành đánh giá cho ca “${job.title}”. Đánh giá hiện đã được công khai và điểm uy tín đã được cập nhật.`
        ]
      );
      await client.query(
        'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
        [
          req.user.id,
          'Đánh giá hai chiều đã được công khai 🎉',
          `Cả bạn và đối tác đều đã hoàn thành đánh giá cho ca “${job.title}”. Đánh giá hiện đã được công khai và điểm uy tín đã được cập nhật.`
        ]
      );
    } else {
      // Bên kia chưa đánh giá: thông báo bảo mật
      await client.query(
        'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
        [
          targetRevieweeId,
          'Đối tác đã gửi đánh giá ca làm việc ✉️',
          `Đối tác đã gửi đánh giá cho bạn về ca làm “${job.title}”. Theo quy định chống trả đũa, đánh giá sẽ được bảo mật và tự động mở khóa khi bạn cũng hoàn thành đánh giá hoặc sau 7 ngày.`
        ]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({
      review: newReview,
      message: isVisibleNow
        ? 'Cả hai bên đã đánh giá xong! Đánh giá đã được công khai và cập nhật điểm uy tín.'
        : 'Gửi đánh giá thành công! Đánh giá sẽ được hiển thị khi đối tác cũng hoàn thành đánh giá hoặc sau 7 ngày (chống trả đũa).'
    });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Bạn đã gửi đánh giá cho đối tác này trong ca làm này rồi.' });
    }
    next(err);
  } finally {
    client.release();
  }
}

export async function getEmployerReviews(req, res, next) {
  try {
    const { id } = req.params;
    const empResult = await pool.query(
      `SELECT u.id, u.full_name, u.is_verified, 
              COALESCE(ep.business_name, u.full_name) AS business_name, 
              ep.description, ep.address, 
              COALESCE(ep.rating, 5.0) AS rating,
              ep.total_reviews
       FROM users u 
       LEFT JOIN employer_profiles ep ON ep.user_id = u.id 
       WHERE u.id = $1`,
      [id]
    );

    if (!empResult.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ nhà tuyển dụng.' });
    }

    const reviews = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, 
              u.full_name AS reviewer_name, j.title AS job_title
       FROM reviews r 
       JOIN users u ON u.id = r.reviewer_id 
       JOIN jobs j ON j.id = r.job_id 
       WHERE r.reviewee_id = $1 AND r.is_visible = TRUE
       ORDER BY r.created_at DESC LIMIT 50`,
      [id]
    );

    res.json({ employer: empResult.rows[0], reviews: reviews.rows });
  } catch (err) {
    next(err);
  }
}

export async function getJobReviews(req, res, next) {
  try {
    const { jobId } = req.params;
    const reviews = await pool.query(
      `SELECT r.id, r.job_id, r.reviewer_id, r.reviewee_id, r.rating, r.comment, r.created_at,
              u1.full_name AS reviewer_name, u1.role AS reviewer_role,
              u2.full_name AS reviewee_name, u2.role AS reviewee_role
       FROM reviews r
       JOIN users u1 ON u1.id = r.reviewer_id
       JOIN users u2 ON u2.id = r.reviewee_id
       WHERE r.job_id = $1 AND r.is_visible = TRUE
       ORDER BY r.created_at DESC`,
      [jobId]
    );
    res.json({ reviews: reviews.rows });
  } catch (err) {
    next(err);
  }
}

export async function getUserReviews(req, res, next) {
  try {
    const { id } = req.params;
    const reviews = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, r.job_id,
              u.full_name AS reviewer_name, u.role AS reviewer_role,
              j.title AS job_title
       FROM reviews r
       JOIN users u ON u.id = r.reviewer_id
       JOIN jobs j ON j.id = r.job_id
       WHERE r.reviewee_id = $1 AND r.is_visible = TRUE
       ORDER BY r.created_at DESC LIMIT 50`,
      [id]
    );
    res.json({ reviews: reviews.rows });
  } catch (err) {
    next(err);
  }
}
