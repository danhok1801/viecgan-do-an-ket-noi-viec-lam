import { pool } from '../config/db.js';

// Lấy ID của Quản trị viên chính
async function getAdminId() {
  const res = await pool.query("SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1");
  return res.rows[0]?.id || 1;
}

// 1. Dành cho Người lao động & Nhà tuyển dụng: Lấy lịch sử tin nhắn với Admin
export async function getMyMessages(req, res, next) {
  try {
    const adminId = await getAdminId();
    const userId = req.user.id;

    // Đánh dấu tin nhắn từ Admin gửi đến mình là đã đọc
    await pool.query(
      'UPDATE support_messages SET is_read = TRUE WHERE receiver_id = $1 AND sender_id = $2 AND is_read = FALSE',
      [userId, adminId]
    );

    const messages = await pool.query(
      `SELECT m.id, m.sender_id, m.receiver_id, m.content, m.is_read, m.created_at,
              u.full_name AS sender_name, u.role AS sender_role, u.avatar_url AS sender_avatar
       FROM support_messages m
       JOIN users u ON u.id = m.sender_id
       WHERE (m.sender_id = $1 AND m.receiver_id = $2)
          OR (m.sender_id = $2 AND m.receiver_id = $1)
       ORDER BY m.created_at ASC`,
      [userId, adminId]
    );

    res.json({
      messages: messages.rows,
      adminId
    });
  } catch (err) {
    next(err);
  }
}

// 2. Dành cho Người lao động & Nhà tuyển dụng: Gửi tin nhắn cho Admin
export async function sendMessageToAdmin(req, res, next) {
  try {
    const { content } = req.body;
    const text = String(content || '').trim();

    if (!text) {
      return res.status(400).json({ message: 'Nội dung tin nhắn không được để trống.' });
    }

    const adminId = await getAdminId();
    const userId = req.user.id;

    const result = await pool.query(
      `INSERT INTO support_messages(sender_id, receiver_id, content)
       VALUES($1, $2, $3)
       RETURNING *`,
      [userId, adminId, text]
    );

    const message = result.rows[0];
    message.sender_name = req.user.fullName || 'Bạn';
    message.sender_role = req.user.role;

    res.status(201).json({ message });
  } catch (err) {
    next(err);
  }
}

// 3. Dành cho Admin: Lấy danh sách tất cả các cuộc hội thoại từ NLĐ & NTD
export async function getAdminConversations(req, res, next) {
  try {
    const query = `
      SELECT u.id, u.full_name, u.email, u.phone, u.role, u.avatar_url, u.is_locked, u.lock_reason,
             (SELECT m.content FROM support_messages m 
              WHERE (m.sender_id = u.id AND m.receiver_id IN (SELECT id FROM users WHERE role = 'admin'))
                 OR (m.sender_id IN (SELECT id FROM users WHERE role = 'admin') AND m.receiver_id = u.id)
              ORDER BY m.created_at DESC LIMIT 1) AS last_message,
             (SELECT m.created_at FROM support_messages m 
              WHERE (m.sender_id = u.id AND m.receiver_id IN (SELECT id FROM users WHERE role = 'admin'))
                 OR (m.sender_id IN (SELECT id FROM users WHERE role = 'admin') AND m.receiver_id = u.id)
              ORDER BY m.created_at DESC LIMIT 1) AS last_message_time,
             (SELECT COUNT(*)::int FROM support_messages m 
              WHERE m.sender_id = u.id 
                AND m.receiver_id IN (SELECT id FROM users WHERE role = 'admin') 
                AND m.is_read = FALSE) AS unread_count
      FROM users u
      WHERE u.role <> 'admin'
        AND u.id IN (
          SELECT sender_id FROM support_messages WHERE receiver_id IN (SELECT id FROM users WHERE role = 'admin')
          UNION
          SELECT receiver_id FROM support_messages WHERE sender_id IN (SELECT id FROM users WHERE role = 'admin')
        )
      ORDER BY last_message_time DESC NULLS LAST;
    `;

    const result = await pool.query(query);
    res.json({ conversations: result.rows });
  } catch (err) {
    next(err);
  }
}

// 4. Dành cho Admin: Lấy lịch sử tin nhắn với 1 người dùng cụ thể
export async function getAdminUserMessages(req, res, next) {
  try {
    const { userId } = req.params;

    // Lấy thông tin người dùng
    const userRes = await pool.query(
      'SELECT id, full_name, email, phone, role, avatar_url, is_locked, lock_reason FROM users WHERE id = $1',
      [userId]
    );

    if (!userRes.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng này.' });
    }

    // Đánh dấu tin nhắn từ user này gửi cho admin là đã đọc
    await pool.query(
      `UPDATE support_messages 
       SET is_read = TRUE 
       WHERE sender_id = $1 
         AND receiver_id IN (SELECT id FROM users WHERE role = 'admin') 
         AND is_read = FALSE`,
      [userId]
    );

    const messages = await pool.query(
      `SELECT m.id, m.sender_id, m.receiver_id, m.content, m.is_read, m.created_at,
              u.full_name AS sender_name, u.role AS sender_role, u.avatar_url AS sender_avatar
       FROM support_messages m
       JOIN users u ON u.id = m.sender_id
       WHERE (m.sender_id = $1 AND m.receiver_id IN (SELECT id FROM users WHERE role = 'admin'))
          OR (m.sender_id IN (SELECT id FROM users WHERE role = 'admin') AND m.receiver_id = $1)
       ORDER BY m.created_at ASC`,
      [userId]
    );

    res.json({
      user: userRes.rows[0],
      messages: messages.rows
    });
  } catch (err) {
    next(err);
  }
}

// 5. Dành cho Admin: Trả lời tin nhắn cho người dùng
export async function adminReplyToUser(req, res, next) {
  try {
    const { userId } = req.params;
    const { content } = req.body;
    const text = String(content || '').trim();

    if (!text) {
      return res.status(400).json({ message: 'Nội dung tin nhắn không được để trống.' });
    }

    const userRes = await pool.query('SELECT id, full_name FROM users WHERE id = $1', [userId]);
    if (!userRes.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng này.' });
    }

    const result = await pool.query(
      `INSERT INTO support_messages(sender_id, receiver_id, content)
       VALUES($1, $2, $3)
       RETURNING *`,
      [req.user.id, userId, text]
    );

    const message = result.rows[0];
    message.sender_name = req.user.fullName || 'Quản trị viên';
    message.sender_role = 'admin';

    // Gửi thông báo đến tài khoản người dùng
    await pool.query(
      'INSERT INTO notifications(user_id, title, body) VALUES($1, $2, $3)',
      [
        userId,
        'Tin nhắn mới từ Ban Quản trị',
        `Quản trị viên đã phản hồi tin nhắn của bạn: "${text.length > 60 ? text.slice(0, 60) + '...' : text}"`
      ]
    );

    res.status(201).json({ message });
  } catch (err) {
    next(err);
  }
}

// 6. Lấy số lượng tin nhắn chưa đọc
export async function getUnreadCount(req, res, next) {
  try {
    let unreadCount = 0;
    if (req.user.role === 'admin') {
      const q = await pool.query(
        "SELECT COUNT(*)::int AS count FROM support_messages WHERE receiver_id IN (SELECT id FROM users WHERE role = 'admin') AND is_read = FALSE"
      );
      unreadCount = q.rows[0]?.count || 0;
    } else {
      const q = await pool.query(
        'SELECT COUNT(*)::int AS count FROM support_messages WHERE receiver_id = $1 AND is_read = FALSE',
        [req.user.id]
      );
      unreadCount = q.rows[0]?.count || 0;
    }
    res.json({ unreadCount });
  } catch (err) {
    next(err);
  }
}

function normalizeVietnamese(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .normalize('NFC')
    .replace(/\s+/g, ' ');
}

function removeVietnameseTones(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function isNameMatch(registered, input) {
  if (!registered || !input) return false;
  const rNorm = normalizeVietnamese(registered);
  const iNorm = normalizeVietnamese(input);
  if (rNorm === iNorm) return true;

  const rNoTone = removeVietnameseTones(registered);
  const iNoTone = removeVietnameseTones(input);
  return rNoTone === iNoTone;
}

// 7. Dành cho Khách / Người dùng bị khóa tài khoản: Gửi tin nhắn hỗ trợ đến Admin
// Yêu cầu: Phải nhập ĐÚNG cả Email/SĐT VÀ Họ tên chủ tài khoản đã đăng ký trong hệ thống
export async function sendGuestMessageToAdmin(req, res, next) {
  try {
    const { fullName = '', email = '', phone = '', reason = 'Hỗ trợ tài khoản', content = '' } = req.body;
    const text = String(content || '').trim();
    const mail = String(email || '').trim().toLowerCase();
    const tel = String(phone || '').trim().replace(/\s+/g, '');
    const name = String(fullName || '').trim();

    if (!mail && !tel) {
      return res.status(400).json({ message: 'Vui lòng nhập Email hoặc Số điện thoại của tài khoản.' });
    }
    if (!name) {
      return res.status(400).json({ message: 'Vui lòng nhập chính xác Họ và tên chủ tài khoản đã đăng ký.' });
    }
    if (!text) {
      return res.status(400).json({ message: 'Vui lòng nhập nội dung cần Admin hỗ trợ hoặc khiếu nại.' });
    }

    const adminId = await getAdminId();

    // 1. Tìm tài khoản theo email hoặc số điện thoại
    let userRes = await pool.query(
      `SELECT id, full_name, email, phone, role, is_locked, lock_reason 
       FROM users 
       WHERE (LOWER(email) = LOWER($1) AND $1 <> '') OR (phone = $2 AND $2 <> '') 
       LIMIT 1`,
      [mail, tel]
    );

    if (userRes.rowCount === 0) {
      return res.status(404).json({
        message: 'Không tìm thấy tài khoản với Email hoặc Số điện thoại này trong hệ thống ViệcGần. Vui lòng kiểm tra lại.'
      });
    }

    const u = userRes.rows[0];

    // 2. Kiểm tra Họ và tên có trùng khớp với tài khoản đã đăng ký hay không (hỗ trợ có dấu và không dấu)
    if (!isNameMatch(u.full_name, name)) {
      return res.status(400).json({
        message: 'Họ và tên KHÔNG TRÙNG KHỚP với thông tin đã đăng ký của tài khoản này. Vui lòng nhập đúng chính xác Họ và tên chủ tài khoản để xác minh danh tính.'
      });
    }

    const senderId = u.id;
    const senderName = u.full_name;
    const isLocked = u.is_locked;

    const prefix = `[${reason.toUpperCase()}${isLocked ? ' - TÀI KHOẢN ĐANG BỊ KHÓA' : ''}]`;
    const fullContent = `${prefix}: ${text} (Xác thực: ${senderName} - ${mail || tel})`;

    const result = await pool.query(
      `INSERT INTO support_messages(sender_id, receiver_id, content)
       VALUES($1, $2, $3)
       RETURNING *`,
      [senderId, adminId, fullContent]
    );

    // Gửi thông báo khẩn cấp đến Admin
    await pool.query(
      `INSERT INTO notifications(user_id, title, body)
       VALUES($1, $2, $3)`,
      [
        adminId,
        `Yêu cầu khiếu nại / hỗ trợ${isLocked ? ' [TÀI KHOẢN BỊ KHÓA]' : ''}: ${senderName}`,
        `Chủ tài khoản ${senderName} (${mail || tel}) vừa gửi khiếu nại: "${text.length > 80 ? text.slice(0, 80) + '...' : text}"`
      ]
    );

    const message = result.rows[0];
    message.sender_name = senderName;
    message.sender_role = u.role || 'user';

    res.status(201).json({
      success: true,
      message: 'Xác thực danh tính thành công! Đã gửi khiếu nại/yêu cầu tới Admin.',
      data: message,
      user: {
        id: senderId,
        fullName: senderName,
        email: u.email,
        phone: u.phone,
        isLocked
      }
    });
  } catch (err) {
    next(err);
  }
}

// 8. Dành cho Khách / Tài khoản bị khóa: Xem lịch sử tin nhắn với Admin qua Email/SĐT và Họ tên
export async function getGuestMessageHistory(req, res, next) {
  try {
    const { email = '', phone = '', fullName = '' } = req.body;
    const mail = String(email || '').trim().toLowerCase();
    const tel = String(phone || '').trim().replace(/\s+/g, '');
    const name = String(fullName || '').trim();

    if (!mail && !tel) {
      return res.status(400).json({ message: 'Vui lòng cung cấp Email hoặc Số điện thoại.' });
    }

    const adminId = await getAdminId();

    const userRes = await pool.query(
      `SELECT id, full_name, email, phone, role, is_locked, lock_reason 
       FROM users 
       WHERE (LOWER(email) = LOWER($1) AND $1 <> '') OR (phone = $2 AND $2 <> '') 
       LIMIT 1`,
      [mail, tel]
    );

    if (!userRes.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản với thông tin này.' });
    }

    const u = userRes.rows[0];

    // Nếu có truyền họ tên thì kiểm tra trùng khớp
    if (name && !isNameMatch(u.full_name, name)) {
      return res.status(400).json({
        message: 'Họ và tên không trùng khớp với tài khoản này.'
      });
    }

    const messages = await pool.query(
      `SELECT m.id, m.sender_id, m.receiver_id, m.content, m.is_read, m.created_at,
              u.full_name AS sender_name, u.role AS sender_role, u.avatar_url AS sender_avatar
       FROM support_messages m
       JOIN users u ON u.id = m.sender_id
       WHERE (m.sender_id = $1 AND m.receiver_id = $2)
          OR (m.sender_id = $2 AND m.receiver_id = $1)
       ORDER BY m.created_at ASC`,
      [u.id, adminId]
    );

    res.json({
      user: {
        id: u.id,
        fullName: u.full_name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        isLocked: u.is_locked,
        lockReason: u.lock_reason
      },
      messages: messages.rows,
      adminId
    });
  } catch (err) {
    next(err);
  }
}

