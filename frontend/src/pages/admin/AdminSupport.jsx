import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';

export default function AdminSupport() {
  const { notify } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlUserId = searchParams.get('userId') ? Number(searchParams.get('userId')) : null;

  const [conversations, setConversations] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(urlUserId);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingConv, setLoadingConv] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  // Messenger layout toggles
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showSidebarInChat, setShowSidebarInChat] = useState(false);

  // Search & Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all'); // 'all' | 'unread' | 'worker' | 'employer' | 'locked'

  // Quick Unlock Modal
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [unlockNote, setUnlockNote] = useState('Đã xác minh danh tính và xử lý qua hỗ trợ trực tuyến');
  const [unlocking, setUnlocking] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 1. Tải danh sách hội thoại
  const loadConversations = useCallback(async (isInitial = false) => {
    if (isInitial) setLoadingConv(true);
    try {
      const res = await api('/admin/support/conversations');
      const convs = res.conversations || [];
      setConversations(convs);
    } catch (e) {
      console.error('Lỗi khi tải danh sách cuộc trò chuyện:', e);
    } finally {
      if (isInitial) setLoadingConv(false);
    }
  }, []);

  // 2. Tải tin nhắn của cuộc trò chuyện được chọn
  const loadThread = useCallback(async (userId, isInitial = false) => {
    if (!userId) return;
    if (isInitial) setLoadingMessages(true);
    try {
      const res = await api(`/admin/support/conversations/${userId}`);
      setSelectedUser(res.user);
      setMessages(res.messages || []);
    } catch (e) {
      console.error('Lỗi khi tải tin nhắn hội thoại:', e);
    } finally {
      if (isInitial) setLoadingMessages(false);
    }
  }, []);

  // Polling danh sách hội thoại mỗi 4 giây
  useEffect(() => {
    loadConversations(true);
    const interval = setInterval(() => {
      loadConversations(false);
    }, 4000);
    return () => clearInterval(interval);
  }, [loadConversations]);

  // Polling thread tin nhắn khi selectedUserId thay đổi
  useEffect(() => {
    if (selectedUserId) {
      loadThread(selectedUserId, true);
      const interval = setInterval(() => {
        loadThread(selectedUserId, false);
      }, 3500);
      return () => clearInterval(interval);
    } else {
      setSelectedUser(null);
      setMessages([]);
    }
  }, [selectedUserId, loadThread]);

  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages]);

  // Đồng bộ url query params
  const handleSelectConversation = (userId) => {
    setSelectedUserId(userId);
    setSearchParams(userId ? { userId } : {});
  };

  // Thu gọn cuộc trò chuyện để trở lại danh sách tin nhắn
  const handleCollapseChat = () => {
    setSelectedUserId(null);
    setSearchParams({});
    setIsFullScreen(false);
  };

  // Gửi tin nhắn trả lời
  const handleSendReply = async (customText) => {
    const text = String(customText || replyText).trim();
    if (!text || !selectedUserId || sending) return;

    setSending(true);
    try {
      const res = await api(`/admin/support/conversations/${selectedUserId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ content: text })
      });
      setReplyText('');
      setMessages((prev) => [...prev, res.message]);
      loadConversations(false);
      setTimeout(scrollToBottom, 50);
    } catch (e) {
      notify?.(e.message || 'Không thể gửi phản hồi.');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendReply();
    }
  };

  // Mở khóa tài khoản ngay trong hỗ trợ
  const handleExecuteUnlock = async () => {
    if (!selectedUser) return;
    setUnlocking(true);
    try {
      const reason = unlockNote.trim() || 'Đã mở khóa sau khi hỗ trợ trực tiếp';
      await api(`/admin/users/${selectedUser.id}/lock`, {
        method: 'PATCH',
        body: JSON.stringify({ isLocked: false, reason })
      });
      notify?.('Đã mở khóa tài khoản thành công!');
      setSelectedUser((prev) => ({ ...prev, is_locked: false, lock_reason: null }));
      setConversations((prev) =>
        prev.map((c) => (c.id === selectedUser.id ? { ...c, is_locked: false, lock_reason: null } : c))
      );
      setUnlockModalOpen(false);

      // Tự động gửi tin nhắn báo cho người dùng
      handleSendReply('Thông báo: Tài khoản của bạn đã được Ban Quản trị xác minh và mở khóa thành công. Bạn có thể tiếp tục sử dụng hệ thống bình thường!');
    } catch (e) {
      notify?.(e.message || 'Không thể mở khóa tài khoản.');
    } finally {
      setUnlocking(false);
    }
  };

  // Lọc hội thoại
  const filteredConvs = conversations.filter((c) => {
    if (roleFilter === 'unread' && !(c.unread_count > 0)) return false;
    if (roleFilter === 'worker' && c.role !== 'worker') return false;
    if (roleFilter === 'employer' && c.role !== 'employer') return false;
    if (roleFilter === 'locked' && !c.is_locked) return false;

    if (search.trim()) {
      const s = search.toLowerCase();
      return (
        c.full_name?.toLowerCase().includes(s) ||
        c.email?.toLowerCase().includes(s) ||
        c.phone?.toLowerCase().includes(s) ||
        c.last_message?.toLowerCase().includes(s)
      );
    }
    return true;
  });

  const totalUnread = conversations.reduce((acc, curr) => acc + (curr.unread_count || 0), 0);

  return (
    <div style={{ paddingBottom: 24 }}>
      {/* Page Header (Ẩn khi bật toàn màn hình chat để tối đa không gian) */}
      {!isFullScreen && (
        <div className="pageTitle" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div className="eyebrow small">QUẢN TRỊ VIÊN · TRUNG TÂM HỖ TRỢ TRỰC TUYẾN</div>
            <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              Hộp thư Hỗ trợ & Trò chuyện
              {totalUnread > 0 && (
                <span
                  style={{
                    fontSize: 12,
                    background: '#ef4444',
                    color: '#fff',
                    padding: '2px 8px',
                    borderRadius: 12,
                    fontWeight: 700
                  }}
                >
                  {totalUnread} tin mới
                </span>
              )}
            </h1>
            <p>
              Tiếp nhận câu hỏi, giải quyết khiếu nại tài khoản và trò chuyện trực tiếp dạng Messenger với Người lao động và Nhà tuyển dụng.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="outlineBtn"
              onClick={() => {
                loadConversations(true);
                if (selectedUserId) loadThread(selectedUserId, true);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
            >
              <Icon name="refresh" size={15} />
              <span>Làm mới</span>
            </button>

            {selectedUserId && (
              <button
                type="button"
                className="outlineBtn"
                onClick={handleCollapseChat}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  borderColor: '#cbd5e1',
                  background: '#f8fafc'
                }}
              >
                <span>← Thu gọn danh sách</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* KHUNG GIAO DIỆN CHAT CHÍNH (MESSENGER WORKSPACE) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            selectedUserId && !showSidebarInChat
              ? '1fr' // Khi đang mở to cuộc trò chuyện
              : selectedUserId && showSidebarInChat
              ? '340px 1fr' // Khi mở to nhưng bật thêm thanh danh sách bên cạnh
              : '1fr', // Khi chưa chọn ai: hiển thị danh sách dạng hộp thư tập trung
          gap: 16,
          height: isFullScreen ? '100vh' : 'calc(100vh - 180px)',
          minHeight: 580,
          background: '#fff',
          borderRadius: isFullScreen ? 0 : 16,
          border: isFullScreen ? 'none' : '1px solid var(--line, #e2e8f0)',
          overflow: 'hidden',
          boxShadow: isFullScreen ? 'none' : '0 8px 30px rgba(0, 0, 0, 0.06)',
          position: isFullScreen ? 'fixed' : 'relative',
          top: isFullScreen ? 0 : 'auto',
          left: isFullScreen ? 0 : 'auto',
          right: isFullScreen ? 0 : 'auto',
          bottom: isFullScreen ? 0 : 'auto',
          zIndex: isFullScreen ? 99999 : 1
        }}
      >
        {/* =========================================================================
            PHẦN 1: DANH SÁCH CUỘC TRÒ CHUYỆN (HIỂN THỊ KHI CHƯA MỞ HOẶC KHI BẬT SIDEBAR)
           ========================================================================= */}
        {(!selectedUserId || showSidebarInChat) && (
          <div
            style={{
              borderRight: selectedUserId ? '1px solid var(--line, #e2e8f0)' : 'none',
              display: 'flex',
              flexDirection: 'column',
              background: '#f8fafc',
              height: '100%',
              maxWidth: !selectedUserId ? 820 : 'none',
              margin: !selectedUserId ? '0 auto' : 0,
              width: '100%',
              borderRadius: !selectedUserId ? 16 : 0
            }}
          >
            {/* Header tìm kiếm & Lọc */}
            <div
              style={{
                padding: '16px 18px',
                borderBottom: '1px solid var(--line, #e2e8f0)',
                background: '#fff'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <b style={{ fontSize: 16, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>💬 Hộp thư tin nhắn</span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      background: '#e0f2fe',
                      color: '#0369a1',
                      padding: '2px 8px',
                      borderRadius: 12
                    }}
                  >
                    {filteredConvs.length}
                  </span>
                </b>

                {selectedUserId && (
                  <button
                    type="button"
                    onClick={() => setShowSidebarInChat(false)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      fontSize: 12,
                      color: '#64748b',
                      cursor: 'pointer',
                      padding: '4px 8px'
                    }}
                    title="Ẩn danh sách bên cạnh để mở to tin nhắn"
                  >
                    Ẩn danh sách ✕
                  </button>
                )}
              </div>

              {/* Thanh tìm kiếm */}
              <div
                className="searchField"
                style={{
                  background: '#f1f5f9',
                  borderRadius: 10,
                  padding: '8px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  border: '1px solid var(--line, #e2e8f0)'
                }}
              >
                <Icon name="search" size={16} />
                <input
                  placeholder="Tìm theo tên, email, SĐT hoặc nội dung..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ border: 0, outline: 0, background: 'transparent', fontSize: 13, width: '100%' }}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 14 }}
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Các thẻ lọc */}
              <div style={{ display: 'flex', gap: 6, marginTop: 12, overflowX: 'auto', paddingBottom: 2 }}>
                {[
                  { id: 'all', label: `Tất cả (${conversations.length})` },
                  {
                    id: 'unread',
                    label: `Chưa đọc (${conversations.filter((c) => c.unread_count > 0).length})`,
                    highlight: totalUnread > 0
                  },
                  { id: 'worker', label: `NLĐ (${conversations.filter((c) => c.role === 'worker').length})` },
                  { id: 'employer', label: `NTD (${conversations.filter((c) => c.role === 'employer').length})` },
                  { id: 'locked', label: `Bị khóa (${conversations.filter((c) => c.is_locked).length})` }
                ].map((tab) => {
                  const isActive = roleFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRoleFilter(tab.id)}
                      style={{
                        fontSize: 11,
                        fontWeight: isActive ? 600 : 500,
                        padding: '5px 12px',
                        borderRadius: 20,
                        background: isActive ? 'var(--brand, #0f766e)' : '#fff',
                        color: isActive ? '#fff' : tab.highlight ? '#b91c1c' : '#475569',
                        border: isActive
                          ? '1px solid var(--brand, #0f766e)'
                          : tab.highlight
                          ? '1px solid #fecaca'
                          : '1px solid #cbd5e1',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Danh sách các cuộc trò chuyện */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {loadingConv && conversations.length === 0 ? (
                <div className="emptyState" style={{ padding: 40, textAlign: 'center' }}>
                  <div className="loadingBar" />
                  <p style={{ color: '#64748b', fontSize: 13, marginTop: 12 }}>Đang tải danh sách hộp thư...</p>
                </div>
              ) : filteredConvs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
                  <span style={{ fontSize: 40 }}>💬</span>
                  <b style={{ display: 'block', marginTop: 12, fontSize: 15, color: '#334155' }}>
                    Không tìm thấy cuộc trò chuyện nào
                  </b>
                  <p style={{ fontSize: 13, marginTop: 6, maxWidth: 380, margin: '6px auto 0' }}>
                    {search
                      ? 'Không có kết quả khớp với từ khóa tìm kiếm của bạn.'
                      : 'Khi người lao động hoặc nhà tuyển dụng gửi tin nhắn hỗ trợ, các hội thoại sẽ hiển thị tại đây.'}
                  </p>
                </div>
              ) : (
                <div style={{ padding: !selectedUserId ? '10px 14px' : '0' }}>
                  {filteredConvs.map((conv) => {
                    const isSelected = selectedUserId === conv.id;
                    const hasUnread = conv.unread_count > 0;

                    return (
                      <div
                        key={conv.id}
                        onClick={() => handleSelectConversation(conv.id)}
                        style={{
                          padding: '14px 16px',
                          display: 'flex',
                          gap: 14,
                          alignItems: 'center',
                          cursor: 'pointer',
                          borderRadius: !selectedUserId ? 12 : 0,
                          marginBottom: !selectedUserId ? 8 : 0,
                          borderBottom: selectedUserId ? '1px solid #f1f5f9' : '1px solid #e2e8f0',
                          background: isSelected
                            ? '#ecfdf5'
                            : hasUnread
                            ? '#ffffff'
                            : !selectedUserId
                            ? '#ffffff'
                            : '#ffffff',
                          borderLeft: isSelected
                            ? '4px solid var(--brand, #0f766e)'
                            : hasUnread
                            ? '4px solid #ef4444'
                            : '4px solid transparent',
                          boxShadow: !selectedUserId ? '0 1px 3px rgba(0,0,0,0.03)' : 'none',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {/* Avatar & Trạng thái */}
                        <div style={{ position: 'relative' }}>
                          {conv.avatar_url ? (
                            <img
                              src={conv.avatar_url}
                              alt="Avatar"
                              style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }}
                            />
                          ) : (
                            <div
                              className="profileAvatar"
                              style={{
                                width: 48,
                                height: 48,
                                fontSize: 18,
                                margin: 0,
                                background: conv.role === 'employer' ? '#fed7aa' : '#bfdbfe',
                                color: conv.role === 'employer' ? '#9a3412' : '#1e40af'
                              }}
                            >
                              {(conv.full_name || 'U').charAt(0)}
                            </div>
                          )}

                          {/* Huy hiệu khóa hoặc role */}
                          {conv.is_locked ? (
                            <span
                              title="Tài khoản đang bị khóa"
                              style={{
                                position: 'absolute',
                                bottom: -2,
                                right: -2,
                                background: '#dc2626',
                                color: '#fff',
                                width: 18,
                                height: 18,
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 10,
                                border: '2px solid #fff'
                              }}
                            >
                              🔒
                            </span>
                          ) : (
                            <span
                              style={{
                                position: 'absolute',
                                bottom: 0,
                                right: 0,
                                background: '#22c55e',
                                width: 12,
                                height: 12,
                                borderRadius: '50%',
                                border: '2px solid #fff'
                              }}
                            />
                          )}
                        </div>

                        {/* Thông tin người dùng & Tin nhắn cuối */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                              <b
                                style={{
                                  fontSize: 14,
                                  color: isSelected ? '#065f46' : hasUnread ? '#0f172a' : '#1e293b',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}
                              >
                                {conv.full_name}
                              </b>

                              <span
                                style={{
                                  fontSize: 10,
                                  padding: '1px 6px',
                                  borderRadius: 10,
                                  background: conv.role === 'employer' ? '#fff7ed' : '#eff6ff',
                                  color: conv.role === 'employer' ? '#c2410c' : '#1d4ed8',
                                  border: conv.role === 'employer' ? '1px solid #ffedd5' : '1px solid #dbeafe',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                {conv.role === 'employer' ? 'NTD' : 'NLĐ'}
                              </span>

                              {conv.is_locked && (
                                <span
                                  style={{
                                    fontSize: 10,
                                    padding: '1px 6px',
                                    borderRadius: 10,
                                    background: '#fef2f2',
                                    color: '#b91c1c',
                                    border: '1px solid #fee2e2',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  Khóa
                                </span>
                              )}
                            </div>

                            <span style={{ fontSize: 11, color: hasUnread ? '#ef4444' : '#94a3b8', whiteSpace: 'nowrap', marginLeft: 8 }}>
                              {conv.last_message_time
                                ? new Date(conv.last_message_time).toLocaleTimeString('vi-VN', {
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })
                                : ''}
                            </span>
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginTop: 4
                            }}
                          >
                            <p
                              style={{
                                margin: 0,
                                fontSize: 13,
                                color: hasUnread ? '#0f172a' : '#64748b',
                                fontWeight: hasUnread ? 600 : 400,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                maxWidth: !selectedUserId ? 450 : 180
                              }}
                            >
                              {conv.last_message || 'Bắt đầu cuộc trò chuyện...'}
                            </p>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              {hasUnread && (
                                <span
                                  style={{
                                    background: '#ef4444',
                                    color: '#fff',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    borderRadius: 12,
                                    padding: '1px 7px',
                                    minWidth: 20,
                                    textAlign: 'center'
                                  }}
                                >
                                  {conv.unread_count}
                                </span>
                              )}

                              {!selectedUserId && (
                                <span
                                  style={{
                                    fontSize: 12,
                                    color: 'var(--brand, #0f766e)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 3,
                                    fontWeight: 600
                                  }}
                                >
                                  Mở chat ➔
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            PHẦN 2: MỞ TO CUỘC HỘI THOẠI (MESSENGER CONVERSATION VIEW)
           ========================================================================= */}
        {selectedUserId && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              background: '#ffffff',
              height: '100%',
              overflow: 'hidden'
            }}
          >
            {selectedUser ? (
              <>
                {/* THANH ĐIỀU HƯỚNG TRÊN CÙNG CỦA CUỘC TRÒ CHUYỆN (MESSENGER HEADER) */}
                <div
                  style={{
                    padding: '12px 20px',
                    borderBottom: '1px solid var(--line, #e2e8f0)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: '#f8fafc',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    {/* NÚT THU GỌN / QUAY LẠI DANH SÁCH */}
                    <button
                      type="button"
                      onClick={handleCollapseChat}
                      className="outlineBtn"
                      title="Thu gọn tin nhắn và quay lại danh sách hộp thư"
                      style={{
                        padding: '6px 12px',
                        fontSize: 12,
                        borderRadius: 8,
                        background: '#fff',
                        borderColor: '#cbd5e1',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: '#334155'
                      }}
                    >
                      <span>← Thu gọn</span>
                    </button>

                    {/* Nút bật/tắt danh sách bên cạnh khi đang chat */}
                    <button
                      type="button"
                      onClick={() => setShowSidebarInChat((prev) => !prev)}
                      title={showSidebarInChat ? 'Ẩn thanh danh sách bên cạnh' : 'Hiện thanh danh sách bên cạnh'}
                      style={{
                        padding: '6px 10px',
                        fontSize: 12,
                        borderRadius: 8,
                        background: showSidebarInChat ? '#e2e8f0' : '#fff',
                        border: '1px solid #cbd5e1',
                        cursor: 'pointer',
                        color: '#475569'
                      }}
                    >
                      {showSidebarInChat ? '☷ Thu sidebar' : '☷ Hiện sidebar'}
                    </button>

                    {/* Avatar người dùng */}
                    <div style={{ position: 'relative' }}>
                      {selectedUser.avatar_url ? (
                        <img
                          src={selectedUser.avatar_url}
                          alt="Avatar"
                          style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          className="profileAvatar"
                          style={{
                            width: 44,
                            height: 44,
                            fontSize: 18,
                            margin: 0,
                            background: selectedUser.role === 'employer' ? '#fed7aa' : '#bfdbfe',
                            color: selectedUser.role === 'employer' ? '#9a3412' : '#1e40af'
                          }}
                        >
                          {(selectedUser.full_name || 'U').charAt(0)}
                        </div>
                      )}

                      {selectedUser.is_locked ? (
                        <span
                          title="Tài khoản đang bị khóa"
                          style={{
                            position: 'absolute',
                            bottom: -2,
                            right: -2,
                            background: '#dc2626',
                            color: '#fff',
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 9,
                            border: '2px solid #fff'
                          }}
                        >
                          🔒
                        </span>
                      ) : (
                        <span
                          style={{
                            position: 'absolute',
                            bottom: 0,
                            right: 0,
                            background: '#22c55e',
                            width: 12,
                            height: 12,
                            borderRadius: '50%',
                            border: '2px solid #fff'
                          }}
                        />
                      )}
                    </div>

                    {/* Tên & Trạng thái người dùng */}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <b style={{ fontSize: 16, color: '#0f172a' }}>{selectedUser.full_name}</b>
                        <span
                          className="rolePill"
                          style={{
                            fontSize: 11,
                            padding: '2px 8px',
                            background: selectedUser.role === 'employer' ? '#fff7ed' : '#eff6ff',
                            color: selectedUser.role === 'employer' ? '#c2410c' : '#1d4ed8',
                            border: selectedUser.role === 'employer' ? '1px solid #fed7aa' : '1px solid #bfdbfe'
                          }}
                        >
                          {selectedUser.role === 'employer' ? 'Nhà tuyển dụng' : 'Người lao động'}
                        </span>

                        {selectedUser.is_locked ? (
                          <span
                            style={{
                              fontSize: 11,
                              padding: '2px 8px',
                              borderRadius: 12,
                              background: '#fef2f2',
                              color: '#b91c1c',
                              border: '1px solid #fecaca',
                              fontWeight: 600
                            }}
                          >
                            🔒 Đang bị khóa
                          </span>
                        ) : (
                          <span
                            style={{
                              fontSize: 11,
                              padding: '2px 8px',
                              borderRadius: 12,
                              background: '#f0fdf4',
                              color: '#15803d',
                              border: '1px solid #bbf7d0'
                            }}
                          >
                            ● Đang hoạt động
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                        Email: <b style={{ color: '#334155' }}>{selectedUser.email}</b> · SĐT:{' '}
                        <b style={{ color: '#334155' }}>{selectedUser.phone || 'Chưa có'}</b>
                      </div>
                    </div>
                  </div>

                  {/* CÁC THAO TÁC NHANH DÀNH CHO ADMIN */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {/* Nút Mở khóa tài khoản nếu tài khoản bị khóa */}
                    {selectedUser.is_locked && (
                      <button
                        type="button"
                        onClick={() => setUnlockModalOpen(true)}
                        style={{
                          background: '#16a34a',
                          color: '#fff',
                          border: 'none',
                          borderRadius: 8,
                          padding: '7px 12px',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          boxShadow: '0 2px 6px rgba(22, 163, 74, 0.3)'
                        }}
                      >
                        <span>🔓 Mở khóa tài khoản</span>
                      </button>
                    )}

                    {/* Xem chi tiết hồ sơ tài khoản */}
                    <Link
                      to={`/admin/users?search=${encodeURIComponent(selectedUser.email)}`}
                      className="miniBtn"
                      target="_blank"
                      style={{
                        background: '#f1f5f9',
                        color: '#334155',
                        textDecoration: 'none',
                        padding: '7px 12px',
                        borderRadius: 8,
                        fontSize: 12,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4
                      }}
                    >
                      <Icon name="search" size={13} />
                      <span>Xem hồ sơ</span>
                    </Link>

                    {/* Phóng to toàn màn hình */}
                    <button
                      type="button"
                      onClick={() => setIsFullScreen((prev) => !prev)}
                      title={isFullScreen ? 'Thu nhỏ cửa sổ' : 'Phóng to toàn màn hình'}
                      style={{
                        background: '#fff',
                        border: '1px solid #cbd5e1',
                        borderRadius: 8,
                        padding: '7px 10px',
                        cursor: 'pointer',
                        fontSize: 13,
                        color: '#475569'
                      }}
                    >
                      {isFullScreen ? '⤡ Thu nhỏ' : '⤢ Phóng to'}
                    </button>
                  </div>
                </div>

                {/* CẢNH BÁO NẾU TÀI KHOẢN ĐANG BỊ KHÓA */}
                {selectedUser.is_locked && (
                  <div
                    style={{
                      background: '#fff1f2',
                      borderBottom: '1px solid #fecdd3',
                      padding: '8px 20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      color: '#9f1239'
                    }}
                  >
                    <div>
                      <b>⚠️ Tài khoản này đang bị khóa:</b> {selectedUser.lock_reason || 'Không rõ lý do.'}
                    </div>
                    <button
                      type="button"
                      onClick={() => setUnlockModalOpen(true)}
                      style={{
                        background: '#be123c',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 6,
                        padding: '3px 10px',
                        fontSize: 11,
                        cursor: 'pointer'
                      }}
                    >
                      Xử lý mở khóa
                    </button>
                  </div>
                )}

                {/* VÙNG DANH SÁCH TIN NHẮN (MESSENGER CHAT BODY) */}
                <div
                  style={{
                    flex: 1,
                    padding: '20px 24px',
                    overflowY: 'auto',
                    background: '#f8fafc',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14
                  }}
                >
                  {/* Banner chào mừng & giới thiệu người dùng trong thread */}
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '16px 20px',
                      background: '#ffffff',
                      borderRadius: 12,
                      border: '1px dashed #cbd5e1',
                      margin: '0 auto 10px',
                      maxWidth: 520
                    }}
                  >
                    <div style={{ fontSize: 24, marginBottom: 4 }}>🤝</div>
                    <b style={{ fontSize: 14, color: '#1e293b' }}>
                      Bắt đầu cuộc trò chuyện hỗ trợ với {selectedUser.full_name}
                    </b>
                    <p style={{ fontSize: 12, color: '#64748b', marginTop: 4, margin: '4px 0 0' }}>
                      Mọi tin nhắn của bạn sẽ được gửi trực tiếp đến người dùng qua cổng hỗ trợ trực tuyến.
                    </p>
                  </div>

                  {loadingMessages && messages.length === 0 ? (
                    <div className="emptyState" style={{ padding: 40, textAlign: 'center' }}>
                      <div className="loadingBar" />
                      <p style={{ fontSize: 13, color: '#64748b', marginTop: 10 }}>Đang tải tin nhắn...</p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 16px', color: '#64748b' }}>
                      <p>Chưa có tin nhắn nào trong cuộc trò chuyện này.</p>
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isAdmin = m.sender_role === 'admin';
                      return (
                        <div
                          key={m.id}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: isAdmin ? 'flex-end' : 'flex-start'
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              marginBottom: 4,
                              marginRight: isAdmin ? 4 : 0,
                              marginLeft: isAdmin ? 0 : 4
                            }}
                          >
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 600,
                                color: isAdmin ? '#0f766e' : '#334155'
                              }}
                            >
                              {isAdmin ? '🛡️ Quản trị viên (Bạn)' : selectedUser.full_name}
                            </span>
                          </div>

                          <div
                            style={{
                              maxWidth: '75%',
                              padding: '11px 16px',
                              borderRadius: isAdmin ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                              background: isAdmin ? 'var(--brand, #0f766e)' : '#ffffff',
                              color: isAdmin ? '#ffffff' : '#1e293b',
                              boxShadow: isAdmin ? '0 2px 10px rgba(15, 118, 110, 0.2)' : '0 2px 8px rgba(0,0,0,0.06)',
                              border: isAdmin ? 'none' : '1px solid #e2e8f0',
                              fontSize: 14,
                              lineHeight: 1.55,
                              wordBreak: 'break-word',
                              whiteSpace: 'pre-wrap'
                            }}
                          >
                            {m.content}
                          </div>

                          <span
                            style={{
                              fontSize: 11,
                              color: '#94a3b8',
                              marginTop: 4,
                              marginRight: isAdmin ? 6 : 0,
                              marginLeft: isAdmin ? 0 : 6
                            }}
                          >
                            {new Date(m.created_at).toLocaleString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              day: '2-digit',
                              month: '2-digit'
                            })}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* MẪU CÂU TRẢ LỜI NHANH TIỆN LỢI */}
                <div
                  style={{
                    padding: '8px 18px',
                    background: '#ffffff',
                    borderTop: '1px solid #f1f5f9',
                    display: 'flex',
                    gap: 8,
                    alignItems: 'center',
                    overflowX: 'auto'
                  }}
                >
                  <span style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap', fontWeight: 600 }}>
                    ⚡ Trả lời nhanh:
                  </span>
                  {[
                    'Chào bạn, Ban Quản trị đã tiếp nhận thông tin và đang xử lý.',
                    'Tài khoản của bạn đã được kiểm tra và mở khóa thành công.',
                    'Bạn vui lòng cung cấp thêm hình ảnh xác thực hoặc hóa đơn cụ thể nhé.',
                    'Yêu cầu hỗ trợ của bạn đã được giải quyết xong.'
                  ].map((template) => (
                    <button
                      key={template}
                      type="button"
                      onClick={() => handleSendReply(template)}
                      style={{
                        fontSize: 11,
                        padding: '5px 12px',
                        background: '#f1f5f9',
                        border: '1px solid #cbd5e1',
                        borderRadius: 14,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        color: '#334155',
                        transition: 'background 0.15s'
                      }}
                      onMouseEnter={(e) => (e.target.style.background = '#e2e8f0')}
                      onMouseLeave={(e) => (e.target.style.background = '#f1f5f9')}
                    >
                      {template}
                    </button>
                  ))}
                </div>

                {/* Ô SOẠN THẢO TIN NHẮN (MESSENGER INPUT BAR) */}
                <div
                  style={{
                    padding: '12px 18px',
                    background: '#ffffff',
                    borderTop: '1px solid var(--line, #e2e8f0)',
                    display: 'flex',
                    gap: 12,
                    alignItems: 'center'
                  }}
                >
                  <textarea
                    rows={2}
                    placeholder={`Nhập tin nhắn gửi ${selectedUser.full_name}... (Nhấn Enter để gửi, Shift+Enter xuống dòng)`}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      borderRadius: 12,
                      border: '1px solid var(--line, #cbd5e1)',
                      fontSize: 13,
                      outline: 'none',
                      resize: 'none',
                      fontFamily: 'inherit',
                      boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.03)'
                    }}
                  />

                  <button
                    type="button"
                    className="primaryBtn"
                    disabled={sending || !replyText.trim()}
                    onClick={() => handleSendReply()}
                    style={{
                      padding: '12px 20px',
                      fontSize: 13,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      borderRadius: 10,
                      cursor: sending || !replyText.trim() ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <span>{sending ? 'Đang gửi...' : 'Gửi'}</span>
                    <Icon name="arrow" size={16} />
                  </button>
                </div>
              </>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: '#64748b',
                  padding: 30
                }}
              >
                <div className="loadingBar" />
                <p style={{ marginTop: 12 }}>Đang mở cuộc trò chuyện...</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* =========================================================================
          MODAL MỞ KHÓA TÀI KHOẢN TRỰC TIẾP TỪ HỖ TRỢ
         ========================================================================= */}
      {unlockModalOpen && selectedUser && (
        <div className="modalBackdrop" style={{ zIndex: 100000 }}>
          <div
            className="modalCard"
            style={{ maxWidth: 460, borderRadius: 14, overflow: 'hidden', padding: 0 }}
          >
            <div
              style={{
                padding: '16px 20px',
                background: '#f0fdf4',
                borderBottom: '1px solid #bbf7d0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <b style={{ color: '#166534', fontSize: 15 }}>🔓 Mở khóa tài khoản: {selectedUser.full_name}</b>
              <button
                type="button"
                onClick={() => setUnlockModalOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: 16, cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: 20 }}>
              <div style={{ marginBottom: 14, fontSize: 13, color: '#334155' }}>
                <p style={{ margin: '0 0 6px' }}>
                  Lý do bị khóa trước đó: <b style={{ color: '#dc2626' }}>{selectedUser.lock_reason || 'Vi phạm chính sách'}</b>
                </p>
                <p style={{ margin: 0, color: '#64748b' }}>
                  Nhập ghi chú hoặc lý do mở khóa sau khi đã xác minh thông tin qua hỗ trợ:
                </p>
              </div>

              <textarea
                rows={3}
                value={unlockNote}
                onChange={(e) => setUnlockNote(e.target.value)}
                placeholder="Ghi chú mở khóa..."
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  className="outlineBtn"
                  onClick={() => setUnlockModalOpen(false)}
                  disabled={unlocking}
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  className="primaryBtn"
                  onClick={handleExecuteUnlock}
                  disabled={unlocking}
                  style={{ background: '#16a34a', borderColor: '#16a34a' }}
                >
                  {unlocking ? 'Đang mở khóa...' : 'Xác nhận mở khóa'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
