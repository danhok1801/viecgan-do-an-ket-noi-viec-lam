import { pool } from '../config/db.js';

export async function getMe(req, res, next) {
  try {
    const query = `
      SELECT u.id, u.full_name, u.email, u.role, u.phone, u.age, u.avatar_url, u.business_photo, u.id_card_front, u.id_card_back,
             u.is_verified, u.verification_status, u.verification_note, u.is_locked, u.lock_reason, u.created_at,
             wp.skills, wp.experience, wp.availability, wp.address, wp.rating AS worker_rating,
             ep.business_name, ep.description, ep.address AS business_address, ep.rating AS employer_rating,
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
      fullName, 
      phone = '', 
      age, 
      avatarUrl, 
      businessPhoto,
      idCardFront, 
      idCardBack,
      address = '', 
      skills = '', 
      experience = '', 
      availability = '', 
      businessName = '', 
      description = '' 
    } = req.body;
    const name = String(fullName || '').trim();

    if (!name) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Họ và tên không được để trống.' });
    }

    const cleanPhone = String(phone || '').replace(/\s+/g, '');
    if (cleanPhone && !/^0\d{9}$/.test(cleanPhone)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.' });
    }

    const updates = ['full_name = $1', 'updated_at = NOW()'];
    const values = [name];
    let idx = 2;

    if (cleanPhone) {
      const phoneConflict = await client.query(
        'SELECT id FROM users WHERE phone = $1 AND id != $2 LIMIT 1',
        [cleanPhone, req.user.id]
      );
      if (phoneConflict.rowCount > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({ message: 'Email hoặc số điện thoại đã được sử dụng.' });
      }
      updates.push(`phone = $${idx++}`);
      values.push(cleanPhone);
    }
    if (age) {
      const numAge = Number(age);
      if (numAge >= 16 && numAge <= 80) {
        updates.push(`age = $${idx++}`);
        values.push(numAge);
      }
    }
    if (avatarUrl !== undefined) {
      updates.push(`avatar_url = $${idx++}`);
      values.push(String(avatarUrl));
    }
    if (businessPhoto !== undefined) {
      updates.push(`business_photo = $${idx++}`);
      values.push(String(businessPhoto));
    }
    if (idCardFront !== undefined && idCardBack !== undefined && idCardFront && idCardBack) {
      updates.push(`id_card_front = $${idx++}`);
      values.push(String(idCardFront));
      updates.push(`id_card_back = $${idx++}`);
      values.push(String(idCardBack));
      updates.push(`verification_status = 'pending'`);
      updates.push(`is_verified = FALSE`);
    }

    values.push(req.user.id);
    await client.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${idx}`, values);

    if (req.user.role === 'worker') {
      await client.query(
        `INSERT INTO worker_profiles(user_id, skills, experience, availability, address)
         VALUES($1, $2, $3, $4, $5)
         ON CONFLICT(user_id) DO UPDATE SET
           skills = EXCLUDED.skills,
           experience = EXCLUDED.experience,
           availability = EXCLUDED.availability,
           address = EXCLUDED.address`,
        [req.user.id, String(skills).slice(0, 2000), String(experience).slice(0, 4000), String(availability).slice(0, 300), String(address).trim()]
      );
    } else if (req.user.role === 'employer') {
      const bName = String(businessName || name).trim().slice(0, 160);
      await client.query(
        `INSERT INTO employer_profiles(user_id, business_name, address, description, business_photo)
         VALUES($1, $2, $3, $4, $5)
         ON CONFLICT(user_id) DO UPDATE SET
           business_name = EXCLUDED.business_name,
           address = EXCLUDED.address,
           description = EXCLUDED.description,
           business_photo = COALESCE(EXCLUDED.business_photo, employer_profiles.business_photo)`,
        [req.user.id, bName, String(address).trim(), String(description).slice(0, 4000), businessPhoto ? String(businessPhoto) : null]
      );
    }

    await client.query('COMMIT');
    res.json({ message: 'Cập nhật hồ sơ thành công.' });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Email hoặc số điện thoại đã được sử dụng.' });
    }
    next(err);
  } finally {
    client.release();
  }
}

export async function getMyApplications(req, res, next) {
  try {
    const query = `
      SELECT a.*, j.title, j.location, j.pay, j.shift, j.status AS job_status,
             COALESCE(ep.business_name, u.full_name) AS company,
             u.full_name AS employer_name,
             COALESCE(j.phone, u.phone) AS employer_phone,
             COALESCE(j.phone, u.phone) AS phone,
             u.avatar_url AS employer_avatar,
             COALESCE(ep.business_photo, u.business_photo, u.avatar_url) AS employer_photo,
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
    const query = `
      SELECT a.*, j.title, j.location, j.pay, j.shift, j.status AS job_status,
             u.full_name, u.email, u.phone, u.age, u.avatar_url, u.is_verified,
             wp.skills, wp.experience, wp.availability, wp.rating AS worker_rating,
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
