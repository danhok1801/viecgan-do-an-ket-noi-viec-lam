import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { signToken } from '../middleware/auth.js';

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
      businessName = ''
    } = req.body;

    const name = String(fullName || '').trim();
    const mail = String(email || '').trim().toLowerCase();
    const tel = String(phone || '').replace(/\s+/g, '');
    const userAge = Number(age) || 20;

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
        await client.query('INSERT INTO worker_profiles(user_id) VALUES($1)', [user.id]);
      } else {
        const bName = String(businessName || name).trim();
        await client.query(
          'INSERT INTO employer_profiles(user_id, business_name, business_photo) VALUES($1, $2, $3)', 
          [user.id, bName, String(businessPhoto || '')]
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
