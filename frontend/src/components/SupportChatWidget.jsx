import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Icon from './Icon';

/**
 * SupportChatWidget - Biểu tượng nổi hỗ trợ khách hàng & Chat 24/7 với Admin
 * - Xuất hiện ở góc phải màn hình trên toàn hệ thống
 * - Người dùng đăng nhập: Chat 2 chiều trực tiếp với Admin
 * - Người dùng chưa đăng nhập / Tài khoản bị khóa: Gửi yêu cầu mở khóa, khiếu nại, nhận phản hồi
 */
export default function SupportChatWidget() {
  const { user, notify } = useAuth();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('appeal'); // 'appeal' | 'chat'
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Dành cho khách / người dùng bị khóa tài khoản
  const [guestContact, setGuestContact] = useState(() => {
    // Nếu đang ở màn hình login, không tải lại dữ liệu cũ mà bắt đầu mới hoàn toàn
    if (typeof window !== 'undefined' && (window.location.pathname === '/login' || window.location.pathname === '/admin/login')) {
      try {
        localStorage.removeItem('viecgan_guest_contact');
      } catch {
        // Bỏ qua
      }
      return {};
    }
    try {
      return JSON.parse(localStorage.getItem('viecgan_guest_contact') || '{}');
    } catch {
      return {};
    }
  });
  const [guestFullName, setGuestFullName] = useState(guestContact.fullName || '');
  const [guestEmailOrPhone, setGuestEmailOrPhone] = useState(guestContact.contact || '');
  const [guestReason, setGuestReason] = useState('Tài khoản bị khóa - Xin mở lại');
  const [guestMessage, setGuestMessage] = useState('');
  const [guestUser, setGuestUser] = useState(null);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Làm mới hộp thư hoàn toàn từ đầu
  const resetToFresh = useCallback(() => {
    try {
      localStorage.removeItem('viecgan_guest_contact');
    } catch {
      // Bỏ qua
    }
    setGuestContact({});
    setGuestFullName('');
    setGuestEmailOrPhone('');
    setGuestReason('Tài khoản bị khóa - Xin mở lại');
    setGuestMessage('');
    setGuestUser(null);
    setMessages([]);
    setInputText('');
    setErrorMessage('');
    setActiveTab('appeal');
    setUnreadCount(0);
  }, []);

  // Ở màn hình login, hộp thư luôn được làm mới từ đầu
  useEffect(() => {
    if (location.pathname === '/login' || location.pathname === '/admin/login') {
      resetToFresh();
    }
  }, [location.pathname, resetToFresh]);

  // 1. Tải tin nhắn nếu đã đăng nhập
  const loadAuthMessages = useCallback(async (isInitial = false) => {
    if (!user || user.role === 'admin') return;
    if (isInitial) setLoading(true);
    try {
      const res = await api('/support/messages');
      setMessages(res.messages || []);
    } catch (e) {
      // Bỏ qua lỗi polling
    } finally {
      if (isInitial) setLoading(false);
    }
  }, [user]);

  // 2. Tải tin nhắn nếu là khách / tài khoản bị khóa
  const loadGuestMessages = useCallback(async (isInitial = false) => {
    const contact = guestContact.contact;
    if (!contact) return;
    if (isInitial) setLoading(true);
    try {
      const res = await api('/support/guest-history', {
        method: 'POST',
        body: JSON.stringify({
          email: contact.includes('@') ? contact : '',
          phone: !contact.includes('@') ? contact : ''
        })
      });
      if (res.user) {
        setGuestUser(res.user);
        setMessages(res.messages || []);
      }
    } catch (e) {
      // Bỏ qua lỗi polling
    } finally {
      if (isInitial) setLoading(false);
    }
  }, [guestContact]);

  // Polling tin nhắn khi widget đang mở
  useEffect(() => {
    if (!isOpen) return;

    if (user && user.role !== 'admin') {
      loadAuthMessages(true);
      const timer = setInterval(() => loadAuthMessages(false), 3500);
      return () => clearInterval(timer);
    } else if (!user && guestContact.contact) {
      loadGuestMessages(true);
      const timer = setInterval(() => loadGuestMessages(false), 3500);
      return () => clearInterval(timer);
    }
  }, [isOpen, user, guestContact, loadAuthMessages, loadGuestMessages]);

  // Kiểm tra số lượng tin nhắn chưa đọc khi widget đóng
  useEffect(() => {
    if (isOpen || !user || user.role === 'admin') {
      setUnreadCount(0);
      return;
    }
    const checkUnread = async () => {
      try {
        const res = await api('/support/unread');
        setUnreadCount(res.unreadCount || 0);
      } catch {
        // Bỏ qua
      }
    };
    checkUnread();
    const timer = setInterval(checkUnread, 10000);
    return () => clearInterval(timer);
  }, [isOpen, user]);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Gửi tin nhắn cho người dùng đã đăng nhập
  const handleSendAuth = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const text = inputText.trim();
    if (!text || sending) return;

    setSending(true);
    try {
      const res = await api('/support/messages', {
        method: 'POST',
        body: JSON.stringify({ content: text })
      });
      setInputText('');
      setMessages((prev) => [...prev, res.message]);
      scrollToBottom();
    } catch (e) {
      notify?.(e.message || 'Không thể gửi tin nhắn.');
    } finally {
      setSending(false);
    }
  };

  const [errorMessage, setErrorMessage] = useState('');

  // Gửi yêu cầu hỗ trợ / mở khóa cho khách / tài khoản bị khóa
  const handleSendGuest = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const contact = guestEmailOrPhone.trim();
    const fullName = guestFullName.trim();
    const content = (guestMessage || inputText).trim();

    setErrorMessage('');

    if (!contact) {
      setErrorMessage('Vui lòng nhập Email hoặc Số điện thoại của tài khoản.');
      return;
    }
    if (!fullName) {
      setErrorMessage('Vui lòng nhập chính xác Họ và tên chủ tài khoản đã đăng ký để xác minh danh tính.');
      return;
    }
    if (!content) {
      setErrorMessage('Vui lòng nhập nội dung cần Admin hỗ trợ hoặc khiếu nại.');
      return;
    }

    setSending(true);
    try {
      const res = await api('/support/guest-message', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email: contact.includes('@') ? contact : '',
          phone: !contact.includes('@') ? contact : '',
          reason: guestReason,
          content
        })
      });

      const newContact = { contact, fullName };
      setGuestContact(newContact);
      localStorage.setItem('viecgan_guest_contact', JSON.stringify(newContact));

      notify?.(res.message || 'Xác thực thành công! Đã gửi yêu cầu tới Admin.');
      setGuestMessage('');
      setInputText('');
      setErrorMessage('');
      setActiveTab('chat');
      if (res.user) {
        setGuestUser(res.user);
      }
      loadGuestMessages(true);
    } catch (e) {
      setErrorMessage(e.message || 'Xác thực thông tin thất bại.');
    } finally {
      setSending(false);
    }
  };

  // Gửi tin nhắn nhanh
  const sendQuick = (txt) => {
    if (user) {
      setInputText(txt);
    } else {
      setGuestMessage(txt);
    }
  };

  // Không hiển thị widget nếu là Admin (Admin đã có trang Support riêng)
  if (user && user.role === 'admin') {
    return null;
  }

  return (
    <>
      {/* ===================== NÚT FLOATING ACTION BUTTON (FAB) ===================== */}
      <div
        className="supportFabWrapper"
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 8
        }}
      >
        {!isOpen && (
          <button
            type="button"
            className="supportFabBtn"
            onClick={() => setIsOpen(true)}
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0f766e 0%, #115e59 100%)',
              color: '#ffffff',
              border: 'none',
              boxShadow: '0 10px 25px -5px rgba(15, 118, 110, 0.45)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              transition: 'all 0.25s ease-in-out'
            }}
            title="Chat hỗ trợ 24/7 với Ban Quản Trị ViệcGần"
          >
            {/* Icon tai nghe CSKH / chat */}
            <span style={{ fontSize: 26 }}>💬</span>

            {/* Chấm xanh Online */}
            <span
              style={{
                position: 'absolute',
                bottom: 2,
                right: 2,
                width: 14,
                height: 14,
                borderRadius: '50%',
                background: '#10b981',
                border: '2px solid #ffffff'
              }}
            />

            {/* Badge tin nhắn chưa đọc */}
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  background: '#ef4444',
                  color: '#ffffff',
                  fontSize: 11,
                  fontWeight: 700,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 6px rgba(239, 68, 68, 0.5)'
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>
        )}
      </div>

      {/* ===================== CỬA SỔ CHAT SUPPORT POPUP ===================== */}
      {isOpen && (
        <div
          className="supportChatDrawer"
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            width: 'min(400px, calc(100vw - 32px))',
            height: 'min(580px, calc(100vh - 48px))',
            background: '#ffffff',
            borderRadius: 18,
            boxShadow: '0 20px 40px -10px rgba(15, 23, 42, 0.22), 0 0 0 1px rgba(0, 0, 0, 0.05)',
            zIndex: 10000,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            animation: 'fadeInUp 0.25s ease-out'
          }}
        >
          {/* Header Cửa sổ Chat */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0f766e 0%, #115e59 100%)',
              color: '#ffffff',
              padding: '16px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: 'rgba(255, 255, 255, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 20
                }}
              >
                🛡️
              </div>
              <div>
                <b style={{ fontSize: 15, display: 'block' }}>Hỗ trợ ViệcGần 24/7</b>
                <span style={{ fontSize: 11, color: '#99f6e4', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#34d399' }} />
                  Ban Quản Trị trực tuyến
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                onClick={resetToFresh}
                title="Làm mới hộp thư từ đầu"
                style={{
                  background: 'rgba(255, 255, 255, 0.15)',
                  border: 'none',
                  color: '#ffffff',
                  padding: '5px 9px',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <span>🔄 Làm mới</span>
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.15)',
                  border: 'none',
                  color: '#ffffff',
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: 15
                }}
                title="Đóng cửa sổ hỗ trợ"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Subheader / Tabs nếu là Khách / Tài khoản bị khóa */}
          {!user && (
            <div
              style={{
                display: 'flex',
                background: '#f1f5f9',
                borderBottom: '1px solid #e2e8f0',
                padding: '4px'
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('appeal')}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  background: activeTab === 'appeal' ? '#ffffff' : 'transparent',
                  color: activeTab === 'appeal' ? '#0f766e' : '#64748b',
                  boxShadow: activeTab === 'appeal' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  cursor: 'pointer'
                }}
              >
                📝 Gửi yêu cầu mở khóa
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  background: activeTab === 'chat' ? '#ffffff' : 'transparent',
                  color: activeTab === 'chat' ? '#0f766e' : '#64748b',
                  boxShadow: activeTab === 'chat' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  cursor: 'pointer'
                }}
              >
                💬 Hội thoại ({messages.length})
              </button>
            </div>
          )}

          {/* Body Cửa sổ Chat */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 16,
              background: '#f8fafc',
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            }}
          >
            {/* TAB GỬI YÊU CẦU MỞ KHÓA CHO KHÁCH */}
            {!user && activeTab === 'appeal' ? (
              <form onSubmit={handleSendGuest} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div
                  style={{
                    background: '#fef3c7',
                    border: '1px solid #fde68a',
                    borderRadius: 10,
                    padding: '10px 12px',
                    fontSize: 12,
                    color: '#92400e',
                    lineHeight: 1.5
                  }}
                >
                  <b>🛡️ Xác thực danh tính chủ tài khoản:</b>
                  <div>Để bảo mật và tránh mạo danh, bạn cần nhập đúng cả <b>Email/Số điện thoại</b> và <b>Họ và tên</b> đã đăng ký thì mới được gửi khiếu nại tới Admin.</div>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                    Email hoặc Số điện thoại tài khoản <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    value={guestEmailOrPhone}
                    onChange={(e) => {
                      setGuestEmailOrPhone(e.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    placeholder="ví dụ: worker@viecgan.local hoặc 0912345678"
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      background: '#fff'
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                    Họ và tên chủ tài khoản (phải khớp chính xác) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    value={guestFullName}
                    onChange={(e) => {
                      setGuestFullName(e.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    placeholder="Ví dụ: Nguyễn Minh Anh, Bếp Nhà Mộc..."
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      background: '#fff'
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                    Vấn đề cần hỗ trợ / khiếu nại
                  </label>
                  <select
                    value={guestReason}
                    onChange={(e) => setGuestReason(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      background: '#fff'
                    }}
                  >
                    <option value="Tài khoản bị khóa - Xin mở lại">🔒 Tài khoản bị khóa - Xin xem xét mở lại</option>
                    <option value="Quên mật khẩu / Sự cố đăng nhập">🔑 Quên mật khẩu / Sự cố đăng nhập</option>
                    <option value="Khiếu nại ca làm việc">⚠️ Khiếu nại ca làm việc / thù lao</option>
                    <option value="Hỗ trợ duyệt CCCD">🪪 Nhờ kiểm tra duyệt định danh CCCD</option>
                    <option value="Vấn đề khác">Khác</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', display: 'block', marginBottom: 4 }}>
                    Nội dung chi tiết khiếu nại tới Admin <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={guestMessage}
                    onChange={(e) => {
                      setGuestMessage(e.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    placeholder="Mô tả sự cố hoặc lý do xin mở khóa tài khoản..."
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      fontSize: 13,
                      background: '#fff',
                      resize: 'none'
                    }}
                  />
                </div>

                {/* Thông báo lỗi nếu thông tin không khớp */}
                {errorMessage && (
                  <div
                    style={{
                      background: '#fef2f2',
                      border: '1px solid #f87171',
                      borderRadius: 8,
                      padding: '10px 12px',
                      color: '#991b1b',
                      fontSize: 12,
                      lineHeight: 1.5,
                      display: 'flex',
                      gap: 8,
                      alignItems: 'flex-start'
                    }}
                  >
                    <span style={{ fontSize: 16 }}>⚠️</span>
                    <div>
                      <b>Xác minh thất bại:</b>
                      <div>{errorMessage}</div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="primaryBtn full"
                  style={{
                    padding: '11px',
                    fontWeight: 700,
                    fontSize: 13,
                    background: '#0f766e',
                    borderColor: '#0f766e'
                  }}
                >
                  {sending ? 'Đang xác thực thông tin...' : 'Xác thực & Gửi khiếu nại tới Admin →'}
                </button>
              </form>
            ) : (
              /* TAB HIỂN THỊ HỘI THOẠI TRÒ CHUYỆN */
              <>
                {/* Thông báo nếu tài khoản đang bị khóa */}
                {guestUser && guestUser.isLocked && (
                  <div
                    style={{
                      background: '#fee2e2',
                      border: '1px solid #fca5a5',
                      borderRadius: 10,
                      padding: '10px 12px',
                      fontSize: 12,
                      color: '#991b1b',
                      lineHeight: 1.5
                    }}
                  >
                    <b>⚠️ Tài khoản ({guestUser.email || guestUser.phone}) hiện đang bị tạm khóa.</b>
                    <div>Lý do khóa: <i>{guestUser.lockReason || 'Vi phạm chính sách nền tảng'}</i></div>
                    <div style={{ marginTop: 4 }}>Bạn có thể gửi tin nhắn bên dưới để Admin xem xét mở lại tài khoản!</div>
                  </div>
                )}

                {/* Tin nhắn chào mừng tự động */}
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: '#0f766e',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 14,
                      flexShrink: 0
                    }}
                  >
                    VG
                  </div>
                  <div
                    style={{
                      maxWidth: '80%',
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '4px 14px 14px 14px',
                      padding: '10px 12px',
                      fontSize: 13,
                      color: '#1e293b',
                      lineHeight: 1.5,
                      boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
                    }}
                  >
                    Xin chào {user ? user.fullName : 'bạn'}! Ban Quản Trị ViệcGần luôn sẵn sàng lắng nghe và hỗ trợ giải quyết mọi vấn đề (mở khóa tài khoản, duyệt hồ sơ CCCD, thắc mắc ca làm việc). Bạn cần hỗ trợ gì hôm nay?
                  </div>
                </div>

                {/* Danh sách tin nhắn */}
                {loading ? (
                  <div style={{ textAlign: 'center', padding: '20px 0', color: '#64748b', fontSize: 12 }}>
                    Đang tải cuộc trò chuyện...
                  </div>
                ) : (
                  messages.map((m) => {
                    const isFromAdmin = m.sender_role === 'admin';
                    return (
                      <div
                        key={m.id}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: isFromAdmin ? 'flex-start' : 'flex-end',
                          gap: 3
                        }}
                      >
                        <div
                          style={{
                            maxWidth: '82%',
                            padding: '10px 13px',
                            borderRadius: isFromAdmin ? '4px 14px 14px 14px' : '14px 4px 14px 14px',
                            background: isFromAdmin ? '#ffffff' : '#0f766e',
                            color: isFromAdmin ? '#1e293b' : '#ffffff',
                            border: isFromAdmin ? '1px solid #e2e8f0' : 'none',
                            fontSize: 13,
                            lineHeight: 1.5,
                            wordBreak: 'break-word',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
                          }}
                        >
                          {m.content}
                        </div>
                        <span style={{ fontSize: 10, color: '#94a3b8' }}>
                          {new Date(m.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                          {isFromAdmin && ' · Admin'}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Gợi ý tin nhắn nhanh */}
          {(user || (!user && activeTab === 'chat' && guestContact.contact)) && (
            <div
              style={{
                display: 'flex',
                gap: 6,
                padding: '8px 12px',
                background: '#f8fafc',
                borderTop: '1px solid #f1f5f9',
                overflowX: 'auto',
                whiteSpace: 'nowrap'
              }}
            >
              <button
                type="button"
                onClick={() => sendQuick('Nhờ Admin hỗ trợ mở khóa tài khoản giúp tôi')}
                style={{
                  fontSize: 11,
                  padding: '4px 8px',
                  borderRadius: 999,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                🔓 Xin mở khóa tài khoản
              </button>
              <button
                type="button"
                onClick={() => sendQuick('Nhờ Admin kiểm tra duyệt CCCD')}
                style={{
                  fontSize: 11,
                  padding: '4px 8px',
                  borderRadius: 999,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                🪪 Duyệt CCCD
              </button>
              <button
                type="button"
                onClick={() => sendQuick('Tôi cần hỗ trợ về ca làm việc')}
                style={{
                  fontSize: 11,
                  padding: '4px 8px',
                  borderRadius: 999,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                💼 Ca làm việc
              </button>
            </div>
          )}

          {/* Footer Input nhập tin nhắn */}
          {(user || (!user && activeTab === 'chat' && guestContact.contact)) ? (
            <form
              onSubmit={user ? handleSendAuth : handleSendGuest}
              style={{
                padding: '10px 14px',
                background: '#ffffff',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                gap: 8,
                alignItems: 'center'
              }}
            >
              <input
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Nhập tin nhắn tới Admin..."
                style={{
                  flex: 1,
                  padding: '9px 12px',
                  borderRadius: 20,
                  border: '1px solid #cbd5e1',
                  fontSize: 13,
                  outline: 'none',
                  background: '#f8fafc'
                }}
              />
              <button
                type="submit"
                disabled={sending || !inputText.trim()}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: inputText.trim() ? '#0f766e' : '#cbd5e1',
                  color: '#ffffff',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: inputText.trim() ? 'pointer' : 'default',
                  transition: 'background 0.2s',
                  flexShrink: 0
                }}
                title="Gửi tin nhắn"
              >
                ➤
              </button>
            </form>
          ) : !user && activeTab === 'chat' && !guestContact.contact ? (
            <div
              style={{
                padding: '12px 14px',
                background: '#ffffff',
                borderTop: '1px solid #e2e8f0',
                textAlign: 'center'
              }}
            >
              <button
                type="button"
                className="primaryBtn full"
                style={{ fontSize: 13, padding: 9 }}
                onClick={() => setActiveTab('appeal')}
              >
                📝 Nhập thông tin để bắt đầu gửi tin nhắn
              </button>
            </div>
          ) : null}
        </div>
      )}
    </>
  );
}
