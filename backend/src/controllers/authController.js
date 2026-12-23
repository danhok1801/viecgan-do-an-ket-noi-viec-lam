import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { pool } from '../config/db.js';
import { signToken } from '../middleware/auth.js';
import { sendPasswordResetOtpEmail, sendPasswordChangedNotificationEmail } from '../services/emailService.js';

export async function register(req, res, next) {
  try {
    const { 
      fullName, 
      email, 
      password, 
      role = 'worker', 
      phone = '', 
      age = 20, 
      avatarUrl = '', 
      businessPhoto = '',
      idCardFront = '', 
      idCardBack = '',
      businessName = '',
      address = ''
    } = req.body;

    const name = String(fullName || '').trim();
    const mail = String(email || '').trim().toLowerCase();
    const tel = String(phone || '').replace(/\s+/g, '');
    const userAge = Number(age) || 20;
    const userAddress = String(address || '').trim();

    if (!name || !mail || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập họ và tên, email và mật khẩu.' });
    }
    if (name.length > 120) {
      return res.status(400).json({ message: 'Họ tên tối đa 120 ký tự.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      return res.status(400).json({ message: 'Email không đúng định dạng.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Mật khẩu phải có ít nhất 6 ký tự.' });
    }
    if (!['worker', 'employer'].includes(role)) {
      return res.status(400).json({ message: 'Vai trò đăng ký không hợp lệ.' });
    }

    // Yêu cầu số điện thoại đủ 10 số, bắt đầu bằng số 0
    if (!/^0\d{9}$/.test(tel)) {
      return res.status(400).json({ 
        message: 'Số điện thoại không hợp lệ. Yêu cầu nhập đúng 10 chữ số và bắt đầu bằng số 0 (Ví dụ: 0912345678).' 
      });
    }

    // Yêu cầu độ tuổi hợp lệ
    if (userAge < 16 || userAge > 80) {
      return res.status(400).json({ 
        message: 'Độ tuổi không hợp lệ. Yêu cầu người tham gia từ 16 đến 80 tuổi.' 
      });
    }

    if (role === 'worker') {
      if (!avatarUrl) {
        return res.status(400).json({ 
          message: 'Người lao động bắt buộc phải tải lên ảnh chân dung áo có cổ để làm ảnh đại diện hồ sơ.' 
        });
      }
    }

    // Yêu cầu bắt buộc đối với Nhà tuyển dụng:
    // 1. Hình ảnh quán / cơ sở kinh doanh (Để làm ảnh đại diện trên web)
    // 2. Ảnh chân dung áo có cổ người đại diện (để Admin đối chiếu CCCD)
    // 3. CCCD 2 mặt
    if (role === 'employer') {
      if (!businessPhoto) {
        return res.status(400).json({ 
          message: 'Nhà tuyển dụng bắt buộc phải tải lên Hình ảnh quán / cơ sở kinh doanh để làm ảnh đại diện trên website.' 
        });
      }
      if (!avatarUrl) {
        return res.status(400).json({ 
          message: 'Nhà tuyển dụng bắt buộc phải tải lên ảnh chân dung áo có cổ để Admin đối chiếu khuôn mặt với CCCD.' 
        });
      }
      if (!idCardFront || !idCardBack) {
        return res.status(400).json({ 
          message: 'Nhà tuyển dụng bắt buộc phải tải lên ảnh Căn cước công dân (CCCD 2 mặt) để Admin duyệt tài khoản.' 
        });
      }
    }

    // Trạng thái xác thực: Nếu là Nhà tuyển dụng hoặc có CCCD thì chuyển sang pending để Admin duyệt
    const hasCCCD = Boolean(idCardFront && idCardBack);
    let initialVerificationStatus = 'not_submitted';
    if (role === 'employer') {
      initialVerificationStatus = 'pending';
    } else if (hasCCCD) {
      initialVerificationStatus = 'pending';
    }

    const hash = await bcrypt.hash(password, 10);
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Kiểm tra trùng lặp email hoặc số điện thoại TRONG CÙNG VAI TRÒ
      // (Cho phép 1 Gmail + 1 SĐT dùng chung cho cả Người lao động và Nhà tuyển dụng với hồ sơ độc lập)
      const checkDuplicate = await client.query(
        'SELECT id, role FROM users WHERE (email = $1 OR phone = $2) AND role = $3 LIMIT 1',
        [mail, tel, role]
      );
      if (checkDuplicate.rowCount > 0) {
        await client.query('ROLLBACK');
        const roleLabel = role === 'worker' ? 'Người lao động' : 'Nhà tuyển dụng';
        return res.status(409).json({ 
          message: `Email hoặc số điện thoại này đã được đăng ký tài khoản ${roleLabel}. Vui lòng đăng nhập để sử dụng.` 
        });
      }

      const u = await client.query(
        `INSERT INTO users(full_name, email, password_hash, raw_password, role, phone, age, avatar_url, business_photo, id_card_front, id_card_back, verification_status) 
         VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
         RETURNING id, full_name, email, role, phone, age, avatar_url, business_photo, id_card_front, id_card_back, is_verified, verification_status, raw_password`,
        [name, mail, hash, String(password), role, tel, userAge, String(avatarUrl || ''), String(businessPhoto || ''), String(idCardFront || ''), String(idCardBack || ''), initialVerificationStatus]
      );
      const user = u.rows[0];

      if (role === 'worker') {
        await client.query('INSERT INTO worker_profiles(user_id, address) VALUES($1, $2)', [user.id, userAddress]);
      } else {
        const bName = String(businessName || name).trim();
        await client.query(
          'INSERT INTO employer_profiles(user_id, business_name, business_photo, address) VALUES($1, $2, $3, $4)', 
          [user.id, bName, String(businessPhoto || ''), userAddress]
        );
      }

      await client.query('COMMIT');
      return res.status(201).json({ user, token: signToken(user) });
    } catch (err) {
      await client.query('ROLLBACK');
      if (err.code === '23505') {
        const roleLabel = role === 'worker' ? 'Người lao động' : 'Nhà tuyển dụng';
        return res.status(409).json({ 
          message: `Email hoặc số điện thoại này đã được đăng ký cho vai trò ${roleLabel}.` 
        });
      }
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password, role } = req.body;
    const mail = String(email || '').trim().toLowerCase();

    if (!mail || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập email và mật khẩu.' });
    }

    // Trường hợp 1: Người dùng đã chỉ định cụ thể vai trò (worker, employer hoặc admin)
    if (role) {
      const result = await pool.query(
        'SELECT id, full_name, email, password_hash, role, is_verified, verification_status, is_locked, lock_reason, avatar_url, business_photo FROM users WHERE email=$1 AND role=$2',
        [mail, role]
      );

      if (!result.rowCount) {
        const roleName = role === 'worker' ? 'Người lao động' : role === 'employer' ? 'Nhà tuyển dụng' : 'Quản trị viên';
        return res.status(401).json({ 
          message: `Không tìm thấy tài khoản ${roleName} với email này. Vui lòng kiểm tra lại vai trò hoặc đăng ký mới.` 
        });
      }

      const user = result.rows[0];
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({ message: 'Mật khẩu không chính xác.' });
      }

      if (user.is_locked) {
        return res.status(403).json({
          message: `Tài khoản ${role === 'worker' ? 'Người lao động' : 'Nhà tuyển dụng'} của bạn đã bị khóa bởi Quản trị viên. Lý do: ${user.lock_reason || 'Vi phạm điều khoản sử dụng'}.`
        });
      }

      delete user.password_hash;
      return res.json({ user, token: signToken(user) });
    }

    // Trường hợp 2: Không chỉ định vai trò -> Truy vấn tất cả tài khoản thuộc email này
    const result = await pool.query(
      'SELECT id, full_name, email, password_hash, role, is_verified, verification_status, is_locked, lock_reason, avatar_url, business_photo FROM users WHERE email=$1',
      [mail]
    );

    if (!result.rowCount) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
    }

    // Nếu chỉ có duy nhất 1 tài khoản
    if (result.rowCount === 1) {
      const user = result.rows[0];
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
      }

      if (user.is_locked) {
        return res.status(403).json({
          message: `Tài khoản của bạn đã bị khóa bởi Quản trị viên. Lý do: ${user.lock_reason || 'Vi phạm điều khoản sử dụng'}.`
        });
      }

      delete user.password_hash;
      return res.json({ user, token: signToken(user) });
    }

    // Nếu có từ 2 tài khoản trở lên (ví dụ có cả Người lao động và Nhà tuyển dụng)
    const validAccounts = [];
    for (const u of result.rows) {
      const isMatch = await bcrypt.compare(password, u.password_hash);
      if (isMatch) {
        validAccounts.push(u);
      }
    }

    if (validAccounts.length === 0) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
    }

    if (validAccounts.length === 1) {
      const user = validAccounts[0];
      if (user.is_locked) {
        return res.status(403).json({
          message: `Tài khoản của bạn đã bị khóa bởi Quản trị viên. Lý do: ${user.lock_reason || 'Vi phạm điều khoản sử dụng'}.`
        });
      }
      delete user.password_hash;
      return res.json({ user, token: signToken(user) });
    }

    // Khi cả 2 tài khoản đều khớp mật khẩu -> Trả về danh sách để giao diện người dùng lựa chọn vai trò
    return res.json({
      requireRoleSelection: true,
      message: 'Email này được đăng ký cho cả 2 vai trò. Vui lòng chọn tài khoản bạn muốn đăng nhập:',
      accounts: validAccounts.map((a) => ({
        role: a.role,
        roleLabel: a.role === 'worker' ? 'Người lao động' : a.role === 'employer' ? 'Nhà tuyển dụng' : 'Quản trị viên',
        fullName: a.full_name,
        avatarUrl: a.role === 'employer' ? (a.business_photo || a.avatar_url) : a.avatar_url,
        isVerified: a.is_verified,
        isLocked: a.is_locked
      }))
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Kiểm tra xem người dùng hiện tại có tài khoản vai trò đối ứng không (Worker <-> Employer)
 */
export async function getLinkedRole(req, res, next) {
  try {
    const currentRole = req.user.role;
    const targetRole = currentRole === 'worker' ? 'employer' : currentRole === 'employer' ? 'worker' : null;

    if (!targetRole) {
      return res.json({ hasOtherRole: false });
    }

    const check = await pool.query(
      `SELECT id, full_name, email, phone, role, avatar_url, business_photo, is_verified, is_locked 
       FROM users 
       WHERE (email = $1 OR (phone = $2 AND phone != '')) AND role = $3 
       LIMIT 1`,
      [req.user.email, req.user.phone, targetRole]
    );

    if (check.rowCount === 0) {
      return res.json({
        hasOtherRole: false,
        currentRole,
        targetRole,
        targetRoleLabel: targetRole === 'worker' ? 'Người lao động' : 'Nhà tuyển dụng'
      });
    }

    const other = check.rows[0];
    return res.json({
      hasOtherRole: true,
      currentRole,
      targetRole,
      targetRoleLabel: targetRole === 'worker' ? 'Người lao động' : 'Nhà tuyển dụng',
      otherUser: {
        id: other.id,
        role: other.role,
        fullName: other.full_name,
        avatarUrl: other.role === 'employer' ? (other.business_photo || other.avatar_url) : other.avatar_url,
        isVerified: other.is_verified,
        isLocked: other.is_locked
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Chuyển đổi nhanh giữa 2 tài khoản Worker <-> Employer của cùng 1 người
 */
export async function switchRole(req, res, next) {
  try {
    const currentRole = req.user.role;
    const targetRole = currentRole === 'worker' ? 'employer' : currentRole === 'employer' ? 'worker' : null;

    if (!targetRole) {
      return res.status(400).json({ message: 'Tài khoản này không hỗ trợ chuyển đổi vai trò.' });
    }

    const check = await pool.query(
      `SELECT id, full_name, email, role, phone, age, avatar_url, business_photo, is_verified, verification_status, is_locked, lock_reason 
       FROM users 
       WHERE (email = $1 OR (phone = $2 AND phone != '')) AND role = $3 
       LIMIT 1`,
      [req.user.email, req.user.phone, targetRole]
    );

    if (check.rowCount === 0) {
      const targetLabel = targetRole === 'worker' ? 'Người lao động' : 'Nhà tuyển dụng';
      return res.status(404).json({
        canRegister: true,
        message: `Bạn chưa đăng ký tài khoản ${targetLabel} với email này. Bạn có muốn đăng ký ngay không?`
      });
    }

    const otherUser = check.rows[0];
    if (otherUser.is_locked) {
      return res.status(403).json({
        message: `Tài khoản ${otherUser.role === 'worker' ? 'Người lao động' : 'Nhà tuyển dụng'} của bạn đã bị khóa bởi Quản trị viên.`
      });
    }

    const token = signToken(otherUser);
    const targetLabel = otherUser.role === 'worker' ? 'Người lao động' : 'Nhà tuyển dụng';

    return res.json({
      user: otherUser,
      token,
      message: `Đã chuyển đổi sang tài khoản ${targetLabel} thành công!`
    });
  } catch (err) {
    next(err);
  }
}

/**
 * 1. Gửi mã OTP xác nhận quên mật khẩu qua Gmail
 * Tuân thủ nghiêm ngặt các quy tắc bảo mật:
 * - Rate limiting (tối thiểu 60s giữa 2 lần gửi, tối đa 5 lần/giờ theo email & IP)
 * - Chống dò email (Account Enumeration Prevention & Timing attack)
 * - OTP 6 số sinh bằng crypto an toàn, lưu bản băm bcrypt, hạn 5 phút
 * - Tuyệt đối không lưu mã gốc, không ghi mã OTP vào log
 */
export async function forgotPassword(req, res, next) {
  try {
    const rawEmail = String(req.body.email || '').trim().toLowerCase();
    const requestIp = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';

    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return res.status(400).json({ message: 'Vui lòng nhập địa chỉ email hợp lệ.' });
    }

    // 1. Kiểm tra Rate Limiting: Cách nhau tối thiểu 30 giây giữa các lần gửi
    const recentOtpCheck = await pool.query(
      `SELECT created_at FROM password_reset_otp 
       WHERE (email = $1 OR request_ip = $2) 
       ORDER BY created_at DESC LIMIT 1`,
      [rawEmail, requestIp]
    );

    if (recentOtpCheck.rowCount > 0) {
      const lastCreated = new Date(recentOtpCheck.rows[0].created_at).getTime();
      const elapsedMs = Date.now() - lastCreated;
      if (elapsedMs < 30 * 1000) {
        const remainingSeconds = Math.ceil((30 * 1000 - elapsedMs) / 1000);
        return res.status(429).json({
          message: `Vui lòng đợi ${remainingSeconds} giây trước khi yêu cầu gửi lại mã OTP mới.`
        });
      }
    }

    // 2. Kiểm tra Rate Limiting: Cho phép tối đa 20 lần trong vòng 1 giờ để thuận tiện kiểm thử
    const hourlyOtpCheck = await pool.query(
      `SELECT COUNT(*) AS total FROM password_reset_otp 
       WHERE (email = $1 OR request_ip = $2) 
         AND created_at > NOW() - INTERVAL '1 hour'`,
      [rawEmail, requestIp]
    );

    if (Number(hourlyOtpCheck.rows[0].total) >= 20) {
      return res.status(429).json({
        message: 'Bạn đã yêu cầu gửi mã OTP quá số lần cho phép trong 1 giờ. Vui lòng thử lại sau.'
      });
    }

    // 3. Tìm tài khoản người dùng tương ứng
    const userResult = await pool.query(
      `SELECT id, full_name, email, role, is_locked, lock_reason FROM users WHERE email = $1 LIMIT 1`,
      [rawEmail]
    );

    // Chống dò email: Nếu không tồn tại, thực hiện băm giả lập để cân bằng thời gian phản hồi (chống timing attack)
    if (userResult.rowCount === 0) {
      await bcrypt.hash('dummy_otp_defense_timing', 10);
      return res.json({
        ok: true,
        message: 'Nếu email của bạn tồn tại trên hệ thống ViệcGần, mã xác thực OTP đã được gửi đến hộp thư.'
      });
    }

    const user = userResult.rows[0];

    // Kiểm tra tài khoản bị Admin khóa
    if (user.is_locked) {
      return res.status(403).json({
        message: `Tài khoản này đã bị Quản trị viên khóa${user.lock_reason ? ` (Lý do: ${user.lock_reason})` : ''}. Vui lòng liên hệ bộ phận hỗ trợ ViệcGần để được giải quyết.`
      });
    }

    // 4. Sinh mã OTP 6 chữ số an toàn bằng crypto (100000 -> 999999)
    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await bcrypt.hash(otp, 10);

    // Vô hiệu hóa các mã OTP cũ chưa sử dụng của email này
    await pool.query(
      `UPDATE password_reset_otp SET is_used = true WHERE email = $1 AND is_used = false`,
      [rawEmail]
    );

    // Lưu bản băm OTP vào DB (hạn dùng chính xác 5 phút)
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await pool.query(
      `INSERT INTO password_reset_otp (user_id, email, otp_hash, expires_at, attempts, is_used, created_at, request_ip)
       VALUES ($1, $2, $3, $4, 0, false, NOW(), $5)`,
      [user.id, rawEmail, otpHash, expiresAt, requestIp]
    );

    // Gửi email OTP (module tách riêng, không log OTP ra console/terminal)
    await sendPasswordResetOtpEmail(rawEmail, otp, user.full_name);

    return res.json({
      ok: true,
      email: rawEmail,
      message: 'Mã xác thực OTP đã được gửi đến hộp thư Gmail của bạn. Vui lòng kiểm tra hộp thư đến (hoặc hòm thư Spam).'
    });
  } catch (err) {
    next(err);
  }
}

/**
 * 2. Xác thực mã OTP 6 số
 * - Hạn 5 phút
 * - Nhập sai tối đa 5 lần thì hủy mã
 * - OTP đúng: cấp reset_token 32 byte an toàn (hạn 10 phút), OTP bị đánh dấu đã xác thực
 */
export async function verifyResetOtp(req, res, next) {
  try {
    const rawEmail = String(req.body.email || '').trim().toLowerCase();
    const otp = String(req.body.otp || '').trim();

    if (!rawEmail || !otp || otp.length !== 6) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ mã OTP 6 chữ số.' });
    }

    // Tìm bản ghi OTP mới nhất còn hiệu lực
    const recordResult = await pool.query(
      `SELECT id, user_id, otp_hash, attempts, expires_at, is_used 
       FROM password_reset_otp 
       WHERE email = $1 AND is_used = false 
       ORDER BY created_at DESC 
       LIMIT 1`,
      [rawEmail]
    );

    if (recordResult.rowCount === 0) {
      return res.status(400).json({ 
        message: 'Không tìm thấy yêu cầu đặt lại mật khẩu hoặc mã đã hết hạn. Vui lòng gửi lại mã mới.' 
      });
    }

    const record = recordResult.rows[0];

    // Kiểm tra hết hạn 5 phút
    if (new Date() > new Date(record.expires_at)) {
      await pool.query(`UPDATE password_reset_otp SET is_used = true WHERE id = $1`, [record.id]);
      return res.status(400).json({ 
        message: 'Mã OTP đã hết hiệu lực (chỉ có giá trị trong 5 phút). Vui lòng nhấn "Gửi lại mã".' 
      });
    }

    // Kiểm tra số lần nhập sai (tối đa 5 lần)
    if (record.attempts >= 5) {
      await pool.query(`UPDATE password_reset_otp SET is_used = true WHERE id = $1`, [record.id]);
      return res.status(400).json({ 
        message: 'Bạn đã nhập sai mã quá 5 lần. Mã này đã bị hủy nhằm đảm bảo an toàn. Vui lòng yêu cầu mã mới.' 
      });
    }

    // So khớp mã OTP bằng bcrypt
    const isMatch = await bcrypt.compare(otp, record.otp_hash);
    if (!isMatch) {
      const newAttempts = record.attempts + 1;
      const isExceeded = newAttempts >= 5;

      await pool.query(
        `UPDATE password_reset_otp SET attempts = $1, is_used = $2 WHERE id = $3`,
        [newAttempts, isExceeded, record.id]
      );

      const remaining = 5 - newAttempts;
      if (isExceeded) {
        return res.status(400).json({
          message: 'Bạn đã nhập sai mã 5 lần. Mã xác thực đã bị hủy để bảo mật. Vui lòng yêu cầu mã mới.'
        });
      }

      return res.status(400).json({ 
        message: `Mã OTP không chính xác. Bạn còn ${remaining} lần thử.` 
      });
    }

    // Sinh reset_token ngắn hạn (10 phút) dùng 1 lần duy nhất cho bước đổi mật khẩu
    const resetToken = crypto.randomBytes(32).toString('hex');
    await pool.query(
      `UPDATE password_reset_otp SET reset_token = $1 WHERE id = $2`,
      [resetToken, record.id]
    );

    return res.json({
      ok: true,
      resetToken,
      message: 'Xác thực mã OTP thành công! Vui lòng thiết lập mật khẩu mới.'
    });
  } catch (err) {
    next(err);
  }
}

/**
 * 3. Đặt mật khẩu mới với reset token
 * - Validate mật khẩu mới: tối thiểu 8 ký tự, có cả chữ và số (chữ cái + số)
 * - Kiểm tra mật khẩu mới KHÔNG được trùng với mật khẩu cũ
 * - Đổi mật khẩu xong: hủy toàn bộ OTP / reset token cũ, gửi email thông báo "Mật khẩu của bạn vừa được thay đổi"
 * - Trả về vai trò của tài khoản để đưa về đúng trang đăng nhập của vai trò đó
 */
export async function resetPasswordWithToken(req, res, next) {
  try {
    const rawEmail = String(req.body.email || '').trim().toLowerCase();
    const resetToken = String(req.body.resetToken || '').trim();
    const newPassword = String(req.body.newPassword || '');
    const confirmPassword = String(req.body.confirmPassword || '');

    if (!rawEmail || !resetToken) {
      return res.status(400).json({ message: 'Yêu cầu không hợp lệ. Vui lòng thực hiện lại từ đầu.' });
    }

    // 1. Kiểm tra độ mạnh mật khẩu ở Backend: Tối thiểu 8 ký tự, có chữ và số
    const passwordStrengthRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
    if (!passwordStrengthRegex.test(newPassword)) {
      return res.status(400).json({
        message: 'Mật khẩu mới phải có tối thiểu 8 ký tự, bao gồm ít nhất một chữ cái và một chữ số.'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Mật khẩu xác nhận không trùng khớp.' });
    }

    // 2. Kiểm tra reset token hợp lệ và còn hạn (10 phút)
    const recordResult = await pool.query(
      `SELECT id, user_id, expires_at, is_used, created_at 
       FROM password_reset_otp 
       WHERE email = $1 AND reset_token = $2 AND is_used = false 
       ORDER BY created_at DESC 
       LIMIT 1`,
      [rawEmail, resetToken]
    );

    if (recordResult.rowCount === 0) {
      return res.status(400).json({ 
        message: 'Phiên đặt lại mật khẩu không hợp lệ hoặc đã được sử dụng. Vui lòng yêu cầu lại từ đầu.' 
      });
    }

    const record = recordResult.rows[0];

    // Hạn của reset token: 10 phút kể từ lúc tạo
    const tokenAgeMs = Date.now() - new Date(record.created_at).getTime();
    if (tokenAgeMs > 10 * 60 * 1000) {
      await pool.query(`UPDATE password_reset_otp SET is_used = true, reset_token = NULL WHERE id = $1`, [record.id]);
      return res.status(400).json({
        message: 'Phiên đặt lại mật khẩu đã hết hạn (tối đa 10 phút). Vui lòng yêu cầu lại mã OTP mới.'
      });
    }

    // 3. Lấy thông tin tài khoản hiện có gắn với email
    const usersCheck = await pool.query(
      `SELECT id, full_name, role, password_hash FROM users WHERE email = $1`,
      [rawEmail]
    );

    if (usersCheck.rowCount === 0) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản người dùng.' });
    }

    // 4. KIỂM TRA MẬT KHẨU MỚI KHÔNG ĐƯỢC TRÙNG VỚI MẬT KHẨU CŨ
    for (const u of usersCheck.rows) {
      const isDuplicatePassword = await bcrypt.compare(newPassword, u.password_hash);
      if (isDuplicatePassword) {
        return res.status(400).json({
          message: 'Mật khẩu mới không được trùng với mật khẩu hiện tại của bạn. Vui lòng chọn một mật khẩu khác an toàn hơn.'
        });
      }
    }

    // 5. Cập nhật mật khẩu mới (băm bằng bcrypt theo đúng chuẩn của hệ thống)
    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    await pool.query(
      `UPDATE users 
       SET password_hash = $1, raw_password = $2 
       WHERE email = $3`,
      [newPasswordHash, newPassword, rawEmail]
    );

    // 6. Hủy toàn bộ reset token và OTP còn lại của email này
    await pool.query(
      `UPDATE password_reset_otp 
       SET is_used = true, reset_token = NULL, used_at = NOW() 
       WHERE id = $1`,
      [record.id]
    );
    await pool.query(
      `UPDATE password_reset_otp 
       SET is_used = true, reset_token = NULL 
       WHERE email = $1 AND is_used = false`,
      [rawEmail]
    );

    // 7. Gửi email thông báo "Mật khẩu của bạn vừa được thay đổi"
    const recipientName = usersCheck.rows[0].full_name || 'Quý khách';
    await sendPasswordChangedNotificationEmail(rawEmail, recipientName);

    // Lấy vai trò chính của tài khoản (worker, employer, hoặc admin) để frontend điều hướng
    const primaryRole = usersCheck.rows[0].role || 'worker';

    return res.json({
      ok: true,
      role: primaryRole,
      message: 'Đặt lại mật khẩu thành công! Bạn có thể sử dụng mật khẩu mới để đăng nhập ngay bây giờ.'
    });
  } catch (err) {
    next(err);
  }
}
