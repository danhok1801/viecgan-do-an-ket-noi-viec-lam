import { pool } from '../config/db.js';
import * as geoService from '../services/geoService.js';
import { processAutoLockExpiredJobs, parseShiftTimes } from '../services/cronService.js';

export async function getJobs(req, res, next) {
  try {
    // Tự động kiểm tra và hủy các việc làm quá giờ kết thúc không có người nhận
    await processAutoLockExpiredJobs().catch(() => {});

    const {
      q = '',
      location = '',
      type = '',
      minPay = '',
      lat = '',
      lng = '',
      maxDistance = '',
      sortBy = 'newest'
    } = req.query;

    const values = [];
    const where = [
      "j.status = 'open'",
      "(j.shift_end_at IS NULL OR j.shift_end_at > NOW())",
      "(j.shift_start_at IS NULL OR j.shift_start_at > NOW())"
    ];

    if (q) {
      values.push(`%${q}%`);
      where.push(`(j.title ILIKE $${values.length} OR j.description ILIKE $${values.length} OR j.location ILIKE $${values.length})`);
    }
    if (location && location !== 'Tất cả khu vực') {
      values.push(`%${location}%`);
      where.push(`j.location ILIKE $${values.length}`);
    }
    if (type && type !== 'Tất cả loại việc') {
      values.push(type);
      where.push(`j.job_type = $${values.length}`);
    }
    if (minPay) {
      values.push(Number(minPay));
      where.push(`j.pay >= $${values.length}`);
    }

    const hasCoords = lat !== '' && lng !== '' && !isNaN(Number(lat)) && !isNaN(Number(lng));
    let distanceSelect = 'COALESCE(j.distance_km, 0) AS distance_km';

    if (hasCoords) {
      values.push(Number(lat));
      const latIdx = values.length;
      values.push(Number(lng));
      const lngIdx = values.length;

      distanceSelect = `
        CASE 
          WHEN j.latitude IS NOT NULL AND j.longitude IS NOT NULL THEN
            ROUND(6371 * acos(least(1.0, greatest(-1.0, 
              cos(radians($${latIdx})) * cos(radians(j.latitude)) * cos(radians(j.longitude) - radians($${lngIdx})) + 
              sin(radians($${latIdx})) * sin(radians(j.latitude))
            )))::numeric, 1)
          ELSE COALESCE(j.distance_km, 0)
        END AS distance_km
      `;

      if (maxDistance && !isNaN(Number(maxDistance))) {
        values.push(Number(maxDistance));
        const maxDistIdx = values.length;
        where.push(`(
          j.latitude IS NULL OR 
          (6371 * acos(least(1.0, greatest(-1.0, 
            cos(radians($${latIdx})) * cos(radians(j.latitude)) * cos(radians(j.longitude) - radians($${lngIdx})) + 
            sin(radians($${latIdx})) * sin(radians(j.latitude))
          ))) <= $${maxDistIdx})
        )`);
      }
    }

    let orderClause = 'j.urgent DESC, j.created_at DESC';
    if (sortBy === 'nearest' && hasCoords) {
      orderClause = 'distance_km ASC, j.urgent DESC, j.created_at DESC';
    }

    let hasAppliedSelect = 'false AS has_applied';
    if (req.user?.id) {
      values.push(req.user.id);
      hasAppliedSelect = `EXISTS(SELECT 1 FROM applications WHERE job_id = j.id AND worker_id = $${values.length}) AS has_applied`;
    }

    const query = `
      SELECT j.id, j.employer_id, j.title, j.description, j.job_type, j.location, 
             COALESCE(j.phone, u.phone) AS phone,
             j.latitude, j.longitude, j.map_url,
             ${distanceSelect},
             ${hasAppliedSelect},
             j.pay, j.shift, j.slots, j.status, j.urgent, j.hidden_reason, j.created_at, j.updated_at,
             j.shift_start_at, j.shift_end_at,
             COALESCE(ep.business_name, u.full_name) AS company,
             u.full_name AS employer_name,
             u.avatar_url AS employer_avatar,
             COALESCE(ep.rating, 5.0) AS employer_rating,
             ep.reputation_score AS employer_reputation_score,
             ep.reputation_level AS employer_reputation_level,
             ep.on_time_pay_rate AS employer_on_time_pay_rate,
             COALESCE(ep.business_photo, u.business_photo, u.avatar_url) AS business_photo,
             u.is_verified AS employer_verified,
             (SELECT COUNT(*) FROM applications WHERE job_id = j.id AND status = 'accepted')::int AS accepted_count
      FROM jobs j
      JOIN users u ON u.id = j.employer_id
      LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
      WHERE ${where.join(' AND ')}
      ORDER BY ${orderClause}
    `;

    const result = await pool.query(query, values);
    res.json({ jobs: result.rows });
  } catch (err) {
    next(err);
  }
}

export async function getJobById(req, res, next) {
  try {
    await processAutoLockExpiredJobs().catch(() => {});
    const { id } = req.params;
    let hasAppliedSelect = 'false AS has_applied';
    const values = [id];
    if (req.user?.id) {
      values.push(req.user.id);
      hasAppliedSelect = `EXISTS(SELECT 1 FROM applications WHERE job_id = j.id AND worker_id = $${values.length}) AS has_applied`;
    }

    const query = `
      SELECT j.*, 
             COALESCE(j.phone, u.phone) AS phone,
             COALESCE(ep.business_name, u.full_name) AS company,
             u.full_name AS employer_name,
             u.avatar_url AS employer_avatar,
             COALESCE(ep.rating, 5.0) AS employer_rating,
             ep.reputation_score AS employer_reputation_score,
             ep.reputation_level AS employer_reputation_level,
             ep.on_time_pay_rate AS employer_on_time_pay_rate,
             COALESCE(ep.business_photo, u.business_photo, u.avatar_url) AS business_photo,
             u.is_verified AS employer_verified,
             ${hasAppliedSelect},
             (SELECT COUNT(*) FROM applications WHERE job_id = j.id AND status = 'accepted')::int AS accepted_count,
             ep.description AS employer_description,
             ep.address AS employer_address
      FROM jobs j
      JOIN users u ON u.id = j.employer_id
      LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
      WHERE j.id = $1
    `;
    const result = await pool.query(query, values);

    if (!result.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy công việc.' });
    }

    res.json({ job: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

export async function createJob(req, res, next) {
  try {
    const {
      title,
      description,
      jobType,
      location,
      phone = '',
      distanceKm = 0,
      pay,
      shift,
      slots = 1,
      urgent = false,
      latitude = null,
      longitude = null,
      mapUrl = null
    } = req.body;

    if (!title || !description || !jobType || !location || !pay || !shift) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ các trường thông tin bắt buộc.' });
    }

    // Kiểm tra phê duyệt: Nhà tuyển dụng phải được Admin duyệt xác thực mới được đăng tin
    const empCheck = await pool.query('SELECT role, phone, is_verified, verification_status FROM users WHERE id = $1', [req.user.id]);
    const emp = empCheck.rows[0];
    if (emp && emp.role === 'employer' && (!emp.is_verified || emp.verification_status !== 'approved')) {
      return res.status(403).json({
        message: 'Tài khoản Nhà tuyển dụng của bạn đang chờ Quản trị viên duyệt xác minh danh tính (ảnh áo có cổ & CCCD). Vui lòng đợi Admin phê duyệt trước khi đăng tin tuyển dụng.'
      });
    }

    // Kiểm tra quy chế uy tín: NTD mức Yếu chỉ được mở tối đa 1 tin (yeu_max_open_jobs = 1)
    const empProfileCheck = await pool.query('SELECT reputation_level FROM employer_profiles WHERE user_id = $1', [req.user.id]);
    if (empProfileCheck.rows[0]?.reputation_level === 'yeu') {
      const openJobsCountRes = await pool.query("SELECT COUNT(*)::int AS count FROM jobs WHERE employer_id = $1 AND status = 'open'", [req.user.id]);
      if ((openJobsCountRes.rows[0]?.count || 0) >= 1) {
        return res.status(403).json({
          message: 'Theo quy chế uy tín ViệcGần, Nhà tuyển dụng ở mức Yếu chỉ được phép mở tối đa 1 tin tuyển dụng cùng lúc.'
        });
      }
    }

    // Xử lý thời điểm bắt đầu và kết thúc ca (shift_start_at, shift_end_at)
    let finalShiftStart = req.body.shiftStartAt ? new Date(req.body.shiftStartAt) : null;
    let finalShiftEnd = req.body.shiftEndAt ? new Date(req.body.shiftEndAt) : null;

    if (!finalShiftStart || !finalShiftEnd || isNaN(finalShiftStart.getTime()) || isNaN(finalShiftEnd.getTime())) {
      const parsed = parseShiftTimes(shift, new Date());
      if (parsed.startAt && parsed.endAt) {
        finalShiftStart = parsed.startAt;
        finalShiftEnd = parsed.endAt;
        const now = new Date();
        if (!/\((\d{1,2})[-/](\d{1,2})\)/.test(String(shift)) && finalShiftStart < now) {
          finalShiftStart.setDate(finalShiftStart.getDate() + 1);
          finalShiftEnd.setDate(finalShiftEnd.getDate() + 1);
        }
      }
    }

    let contactPhone = String(phone || '').replace(/\s+/g, '');
    if (!contactPhone) {
      contactPhone = emp?.phone || req.user?.phone || '';
    }
    if (contactPhone && !/^0\d{9}$/.test(contactPhone)) {
      return res.status(400).json({ message: 'Số điện thoại liên hệ không hợp lệ. Yêu cầu nhập đúng 10 chữ số bắt đầu bằng số 0.' });
    }

    const numericPay = Number(pay);
    const numericSlots = Number(slots);
    const numericDistance = Number(distanceKm);

    if (!Number.isInteger(numericPay) || numericPay <= 0) {
      return res.status(400).json({ message: 'Mức lương phải là số nguyên dương hợp lệ.' });
    }
    if (!Number.isInteger(numericSlots) || numericSlots < 1 || numericSlots > 500) {
      return res.status(400).json({ message: 'Số lượng tuyển phải từ 1 đến 500 người.' });
    }

    let lat = latitude ? Number(latitude) : null;
    let lng = longitude ? Number(longitude) : null;

    if (lat !== null && lng !== null) {
      if (isNaN(lat) || isNaN(lng) || lat < 8.0 || lat > 24.0 || lng < 102.0 || lng > 110.0) {
        return res.status(400).json({
          message: 'Tọa độ địa lý không hợp lệ hoặc nằm ngoài phạm vi lãnh thổ Việt Nam (Vĩ độ: 8.0 - 24.0, Kinh độ: 102.0 - 110.0).'
        });
      }
    }

    let finalMapUrl = mapUrl;

    const isDefaultCoords = lat && lng && Math.abs(lat - 20.985651) < 0.0001 && Math.abs(lng - 105.797204) < 0.0001;
    const isTrieuKhuc = /trieu khuc|triều khúc/i.test(location || '');

    // Nếu chưa có tọa độ hoặc tọa độ bị dính mặc định Triều Khúc mà địa chỉ thực tế là nơi khác
    if (location && (!lat || !lng || (isDefaultCoords && !isTrieuKhuc))) {
      const geoResults = geoService.searchAddress(location);
      if (geoResults && geoResults.length > 0) {
        lat = geoResults[0].lat;
        lng = geoResults[0].lng;
        finalMapUrl = geoResults[0].mapUrl;
      }
    }

    if (!finalMapUrl && lat && lng) {
      finalMapUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
    } else if (!finalMapUrl && location) {
      finalMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
    }

    const result = await pool.query(
      `INSERT INTO jobs(employer_id, title, description, job_type, location, phone, distance_km, pay, shift, slots, urgent, latitude, longitude, map_url, shift_start_at, shift_end_at)
       VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       RETURNING *`,
      [
        req.user.id,
        title.trim(),
        description.trim(),
        jobType.trim(),
        location.trim(),
        contactPhone,
        numericDistance,
        numericPay,
        shift.trim(),
        numericSlots,
        Boolean(urgent),
        lat,
        lng,
        finalMapUrl,
        finalShiftStart,
        finalShiftEnd
      ]
    );

    res.status(201).json({ job: result.rows[0], message: 'Đăng tin tuyển dụng thành công.' });
  } catch (err) {
    next(err);
  }
}

export async function updateJobStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowed = ['open', 'filled', 'completed', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Trạng thái không hợp lệ.' });
    }

    const check = await pool.query('SELECT employer_id, status FROM jobs WHERE id = $1', [id]);
    if (!check.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy công việc.' });
    }

    if (check.rows[0].employer_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Bạn không có quyền cập nhật tin này.' });
    }

    if (check.rows[0].status === 'completed') {
      return res.status(400).json({ message: 'Tin tuyển dụng đã hoàn thành, không thể ẩn hoặc đóng tin được nữa.' });
    }

    const updated = await pool.query('UPDATE jobs SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *', [status, id]);
    res.json({ job: updated.rows[0], message: 'Cập nhật trạng thái tin thành công.' });
  } catch (err) {
    next(err);
  }
}

export async function completeJob(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { id } = req.params;

    const jobResult = await client.query('SELECT * FROM jobs WHERE id = $1 AND employer_id = $2 FOR UPDATE', [id, req.user.id]);
    if (!jobResult.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy tin tuyển dụng của bạn.' });
    }

    const job = jobResult.rows[0];
    if (!['open', 'filled'].includes(job.status)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Chỉ có thể hoàn thành ca làm đang mở hoặc đã đủ người.' });
    }

    // Lấy danh sách worker đang ở trạng thái 'accepted' của ca làm này
    const acceptedWorkers = await client.query("SELECT worker_id FROM applications WHERE job_id = $1 AND status = 'accepted'", [id]);

    await client.query("UPDATE applications SET status = 'completed', updated_at = NOW() WHERE job_id = $1 AND status = 'accepted'", [id]);
    const updatedJob = await client.query("UPDATE jobs SET status = 'completed', updated_at = NOW() WHERE id = $1 RETURNING *", [id]);

    // Tăng completed_jobs_count cho tất cả worker được hoàn thành
    for (const w of acceptedWorkers.rows) {
      await client.query("UPDATE worker_profiles SET completed_jobs_count = completed_jobs_count + 1 WHERE user_id = $1", [w.worker_id]);
      await client.query(
        "INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)",
        [w.worker_id, 'Ca làm đã hoàn tất!', `Nhà tuyển dụng đã xác nhận bạn hoàn thành ca làm “${job.title}”. Bạn hiện đã có thể nhận các công việc mới và gửi đánh giá.`]
      );
    }

    await client.query('COMMIT');
    res.json({ job: updatedJob.rows[0], message: 'Xác nhận hoàn thành ca làm thành công.' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}
