import { pool } from '../config/db.js';

export async function createReview(req, res, next) {
  try {
    const { jobId, rating, comment = '', revieweeId: inputRevieweeId } = req.body;
    const numRating = Number(rating);

    if (!jobId || !Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ message: 'Vui lòng chọn số sao đánh giá hợp lệ từ 1 đến 5 sao.' });
    }

    // Lấy thông tin job
    const jobRes = await pool.query('SELECT id, employer_id, status, title FROM jobs WHERE id = $1', [jobId]);
    if (!jobRes.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy công việc này.' });
    }
    const job = jobRes.rows[0];

    let targetRevieweeId = null;

    if (req.user.id === job.employer_id) {
      // Nhà tuyển dụng đánh giá người lao động
      if (!inputRevieweeId) {
        const appRes = await pool.query(
          "SELECT worker_id FROM applications WHERE job_id = $1 AND status IN ('completed', 'accepted') LIMIT 1",
          [jobId]
        );
        if (!appRes.rowCount) {
          return res.status(400).json({ message: 'Chưa có người lao động nào hoàn thành công việc để đánh giá.' });
        }
        targetRevieweeId = appRes.rows[0].worker_id;
      } else {
        const appRes = await pool.query(
          "SELECT worker_id FROM applications WHERE job_id = $1 AND worker_id = $2 AND status IN ('completed', 'accepted')",
          [jobId, inputRevieweeId]
        );
        if (!appRes.rowCount) {
          return res.status(400).json({ message: 'Người lao động này chưa hoàn thành ca làm của công việc này.' });
        }
        targetRevieweeId = Number(inputRevieweeId);
      }
    } else {
      // Người lao động đánh giá nhà tuyển dụng
      const appRes = await pool.query(
        "SELECT id, status FROM applications WHERE job_id = $1 AND worker_id = $2 AND status IN ('completed', 'accepted')",
        [jobId, req.user.id]
      );
      if (!appRes.rowCount) {
        return res.status(403).json({ message: 'Bạn chỉ có thể đánh giá sau khi ca làm đã hoàn tất thành công.' });
      }
      targetRevieweeId = job.employer_id;
    }

    if (req.user.id === targetRevieweeId) {
      return res.status(400).json({ message: 'Bạn không thể tự đánh giá chính mình.' });
    }

    // Lưu đánh giá vào DB
    const result = await pool.query(
      `INSERT INTO reviews(job_id, reviewer_id, reviewee_id, rating, comment)
       VALUES($1, $2, $3, $4, $5)
       RETURNING *`,
      [jobId, req.user.id, targetRevieweeId, numRating, String(comment).slice(0, 2000)]
    );

    // Cập nhật điểm rating trung bình vào profile của người được đánh giá
    const avgQuery = await pool.query(
      'SELECT ROUND(AVG(rating)::numeric, 1) AS avg_rate, COUNT(*)::int AS count FROM reviews WHERE reviewee_id = $1',
      [targetRevieweeId]
    );
    const avg = avgQuery.rows[0]?.avg_rate || 5.0;
    const total = avgQuery.rows[0]?.count || 0;

    await pool.query('UPDATE worker_profiles SET rating = $1, total_reviews = $2 WHERE user_id = $3', [avg, total, targetRevieweeId]);
    await pool.query('UPDATE employer_profiles SET rating = $1, total_reviews = $2 WHERE user_id = $3', [avg, total, targetRevieweeId]);

    // Gửi thông báo đến người được nhận đánh giá
    await pool.query(
      'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
      [
        targetRevieweeId,
        'Bạn nhận được đánh giá mới',
        `${req.user.fullName || 'Đối tác'} vừa đánh giá bạn ${numRating}★ cho công việc “${job.title}”.`
      ]
    );

    res.status(201).json({ review: result.rows[0], message: 'Gửi đánh giá và nhận xét thành công. Cảm ơn bạn!' });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Bạn đã gửi đánh giá cho đối tác này trong ca làm này rồi.' });
    }
    next(err);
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
       WHERE r.reviewee_id = $1 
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
       WHERE r.job_id = $1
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
       WHERE r.reviewee_id = $1
       ORDER BY r.created_at DESC LIMIT 50`,
      [id]
    );
    res.json({ reviews: reviews.rows });
  } catch (err) {
    next(err);
  }
}
