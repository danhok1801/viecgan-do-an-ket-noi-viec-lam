import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api, formatMoney } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import ReputationBadge from '../../components/ReputationBadge';

export default function AdminUsers() {
  const { notify } = useAuth();
  const [users, setUsers] = useState([]);
  const [busy, setBusy] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [repFilter, setRepFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Quản lý hiển thị mật khẩu từng tài khoản trong bảng
  const [visiblePasswords, setVisiblePasswords] = useState({});

  // User Inspector State
  const [inspectedUser, setInspectedUser] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [showInspectorPassword, setShowInspectorPassword] = useState(false);

  // Đổi mật khẩu người dùng
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  // Khóa / Mở khóa tài khoản
  const [lockModal, setLockModal] = useState(null); // { user, isLocked: boolean }
  const [lockReasonPreset, setLockReasonPreset] = useState('Vi phạm chính sách và điều khoản cộng đồng ViệcGần');
  const [lockReasonText, setLockReasonText] = useState('Vi phạm chính sách và điều khoản cộng đồng ViệcGần');
  const [unlockNote, setUnlockNote] = useState('');
  const [changingLock, setChangingLock] = useState(false);

  const openLockModal = (u, shouldLock) => {
    setLockModal({ user: u, isLocked: shouldLock });
    if (shouldLock) {
      const defaultReason = 'Vi phạm chính sách và điều khoản cộng đồng ViệcGần';
      setLockReasonPreset(defaultReason);
      setLockReasonText(defaultReason);
    } else {
      setUnlockNote('');
    }
  };

  const handleExecuteLock = async (userId, shouldLock, reason) => {
    setChangingLock(true);
    try {
      const res = await api(`/admin/users/${userId}/lock`, {
        method: 'PATCH',
        body: JSON.stringify({ isLocked: shouldLock, reason })
      });
      notify(res.message || (shouldLock ? 'Đã khóa tài khoản thành công.' : 'Đã mở khóa tài khoản thành công.'));
      setLockModal(null);
      await load();
      if (inspectedUser?.user?.id === userId) {
        setInspectedUser((prev) => ({
          ...prev,
          user: { ...prev.user, is_locked: shouldLock, lock_reason: reason }
        }));
      }
    } catch (e) {
      notify(e.message || 'Lỗi khi thay đổi trạng thái khóa.');
    } finally {
      setChangingLock(false);
    }
  };

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api('/admin/overview');
      setUsers(res.users || []);
    } catch (e) {
      notify?.(e.message || 'Lỗi khi tải danh sách người dùng.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const togglePasswordVisibility = (userId) => {
    setVisiblePasswords((prev) => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  const openUserDetails = async (targetUser) => {
    setInspectLoading(true);
    setInspectedUser(targetUser);
    setShowInspectorPassword(false);
    setNewPasswordInput('');
    try {
      const details = await api(`/admin/users/${targetUser.id}/details`);
      setInspectedUser(details);
    } catch (e) {
      console.error(e);
    } finally {
      setInspectLoading(false);
    }
  };

  const verifyUser = async (id, status) => {
    try {
      await api(`/admin/users/${id}/verification`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      notify(status === 'approved' ? 'Đã duyệt xác thực CCCD thành công!' : 'Đã từ chối / thu hồi xác thực CCCD.');
      await load();
      if (inspectedUser?.user?.id === id || inspectedUser?.id === id) {
        setInspectedUser((prev) => ({
          ...prev,
          user: { ...prev.user, verification_status: status, is_verified: status === 'approved' },
          verification_status: status,
          is_verified: status === 'approved'
        }));
      }
    } catch (e) {
      notify(e.message);
    }
  };

  const handleUpdatePassword = async (userId) => {
    if (!newPasswordInput || newPasswordInput.length < 6) {
      notify('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }
    setChangingPass(true);
    try {
      const res = await api(`/admin/users/${userId}/password`, {
        method: 'PUT',
        body: JSON.stringify({ password: newPasswordInput })
      });
      notify(res.message || 'Đã đổi mật khẩu thành công.');
      setNewPasswordInput('');
      await load();
      if (inspectedUser?.user?.id === userId) {
        setInspectedUser((prev) => ({
          ...prev,
          user: { ...prev.user, raw_password: newPasswordInput }
        }));
      }
    } catch (e) {
      notify(e.message || 'Không thể đổi mật khẩu.');
    } finally {
      setChangingPass(false);
    }
  };

  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (repFilter !== 'all') {
      if (repFilter === 'gioi' && u.reputation_level !== 'gioi') return false;
      if (repFilter === 'kha' && u.reputation_level !== 'kha') return false;
      if (repFilter === 'yeu' && u.reputation_level !== 'yeu') return false;
      if (repFilter === 'unrated' && (u.reputation_score !== null && u.reputation_score !== undefined)) return false;
    }
    if (search.trim()) {
      const s = search.toLowerCase();
      return (
        u.full_name?.toLowerCase().includes(s) ||
        u.email?.toLowerCase().includes(s) ||
        u.phone?.toLowerCase().includes(s)
      );
    }
    return true;
  });

  return (
    <div>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small">QUẢN TRỊ VIÊN TOÀN QUYỀN (SUPER ADMIN)</div>
          <h1>Quản lý Thành viên & Mật khẩu hệ thống</h1>
          <p>
            Xem trọn vẹn thông tin từ tài khoản, mật khẩu chữ rõ, CCCD 2 mặt, số điện thoại, độ tuổi đến toàn bộ lịch sử hoạt động.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center', margin: '16px 0', flexWrap: 'wrap' }}>
        <div className="searchField" style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 8, padding: '6px 12px', minWidth: 280 }}>
          <Icon name="search" size={16} />
          <input
            placeholder="Tìm theo họ tên, email, số điện thoại..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ border: 0, outline: 0, fontSize: 13, width: '100%' }}
          />
        </div>

        <div className="adminTabs" style={{ margin: 0 }}>
          <button
            type="button"
            className={roleFilter === 'all' ? 'selected' : ''}
            onClick={() => setRoleFilter('all')}
          >
            Tất cả ({users.length})
          </button>
          <button
            type="button"
            className={roleFilter === 'worker' ? 'selected' : ''}
            onClick={() => setRoleFilter('worker')}
          >
            Người lao động ({users.filter((u) => u.role === 'worker').length})
          </button>
          <button
            type="button"
            className={roleFilter === 'employer' ? 'selected' : ''}
            onClick={() => setRoleFilter('employer')}
          >
            Nhà tuyển dụng ({users.filter((u) => u.role === 'employer').length})
          </button>
        </div>
      </div>

      {/* Bộ lọc Thang điểm uy tín */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>Lọc uy tín:</span>
        {[
          { key: 'all', label: 'Tất cả mức điểm', count: users.length },
          { key: 'gioi', label: '🌟 Giỏi (≥ 70đ)', count: users.filter((u) => u.reputation_level === 'gioi').length },
          { key: 'kha', label: '⚖️ Khá (30 - 69đ)', count: users.filter((u) => u.reputation_level === 'kha').length },
          { key: 'yeu', label: '⚠️ Yếu (< 30đ)', count: users.filter((u) => u.reputation_level === 'yeu').length },
          { key: 'unrated', label: '⏳ Chưa cấp điểm', count: users.filter((u) => u.reputation_score === null || u.reputation_score === undefined).length }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setRepFilter(tab.key)}
            style={{
              padding: '4px 12px',
              fontSize: 12,
              borderRadius: 16,
              border: repFilter === tab.key ? '1px solid #0f766e' : '1px solid #cbd5e1',
              background: repFilter === tab.key ? '#0f766e' : '#fff',
              color: repFilter === tab.key ? '#fff' : '#334155',
              cursor: 'pointer',
              fontWeight: repFilter === tab.key ? 700 : 500
            }}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* Bảng danh sách thành viên */}
      <div className="panel">
        {busy ? (
          <div className="emptyState">
            <div className="loadingBar" />
            <p>Đang tải danh sách thành viên...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="emptyState" style={{ padding: '36px 12px' }}>
            <b>Không tìm thấy người dùng phù hợp.</b>
          </div>
        ) : (
          filtered.map((u) => {
            const isPassVisible = Boolean(visiblePasswords[u.id]);
            const passwordToShow = u.raw_password || '123456';
            const isLockedApply = u.apply_locked_until && new Date(u.apply_locked_until) > new Date();

            return (
              <div
                key={u.id}
                className="adminRow"
                style={{ padding: '14px 0', borderBottom: '1px solid var(--line)' }}
              >
                {u.avatar_url ? (
                  <img
                    src={u.avatar_url}
                    alt="Avatar"
                    style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <div className="profileAvatar smallAvatar" style={{ margin: 0 }}>
                    {(u.full_name || 'N').charAt(0)}
                  </div>
                )}

                <div className="adminRowMain">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <b style={{ fontSize: 15 }}>{u.full_name}</b>
                    <span className="rolePill" style={{ fontSize: 11, padding: '3px 8px' }}>
                      {u.role === 'worker' ? 'Người lao động' : u.role === 'employer' ? 'Nhà tuyển dụng' : 'Quản trị viên'}
                    </span>
                    {u.role !== 'admin' && (
                      <ReputationBadge
                        score={u.reputation_score}
                        level={u.reputation_level}
                        isNew={Number(u.completed_jobs_count || 0) < 3}
                        size="small"
                      />
                    )}
                    {isLockedApply && (
                      <span
                        className="tag"
                        style={{
                          background: '#fef2f2',
                          color: '#dc2626',
                          border: '1px solid #fca5a5',
                          fontSize: 11,
                          fontWeight: 700
                        }}
                      >
                        ⛔ Khóa nộp đơn đến {new Date(u.apply_locked_until).toLocaleDateString('vi-VN')}
                      </span>
                    )}
                    {u.is_verified && (
                      <span className="tag verifiedTag" style={{ fontSize: 11 }}>
                        <Icon name="shield" size={11} /> Đã xác thực
                      </span>
                    )}
                    {u.is_locked ? (
                      <span
                        className="tag"
                        style={{
                          background: '#fef2f2',
                          color: '#b91c1c',
                          border: '1px solid #fecaca',
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: 'help'
                        }}
                        title={u.lock_reason ? `Lý do: ${u.lock_reason}` : 'Tài khoản đang bị khóa'}
                      >
                        🔒 Đã khóa {u.lock_reason ? `(${u.lock_reason})` : ''}
                      </span>
                    ) : (
                      <span
                        className="tag"
                        style={{
                          background: '#f0fdf4',
                          color: '#15803d',
                          border: '1px solid #bbf7d0',
                          fontSize: 11
                        }}
                      >
                        🟢 Hoạt động
                      </span>
                    )}
                  </div>

                  {u.role === 'admin' ? (
                    <span style={{ fontSize: 13, color: '#0f766e', fontWeight: 600, marginTop: 4, display: 'block' }}>
                      🛡️ Tài khoản Quản trị viên tối cao duy nhất · Email: <b>{u.email}</b>
                    </span>
                  ) : (
                    <span style={{ fontSize: 13, color: '#334155', marginTop: 3, display: 'block' }}>
                      Email: <b>{u.email}</b> · SĐT: <b>{u.phone || 'Chưa có'}</b> {u.age ? `· ${u.age} tuổi` : ''}
                    </span>
                  )}

                  {/* Hiển thị mật khẩu trực tiếp trên dòng */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <span style={{ fontSize: 13, color: '#475569' }}>
                      🔑 Mật khẩu: <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4, fontWeight: 700, color: isPassVisible ? '#0f766e' : '#64748b' }}>
                        {isPassVisible ? passwordToShow : '••••••••'}
                      </code>
                    </span>
                    <button
                      type="button"
                      className="textBtn"
                      onClick={() => togglePasswordVisibility(u.id)}
                      style={{ fontSize: 12, padding: '2px 6px' }}
                      title={isPassVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {isPassVisible ? '🙈 Ẩn' : '👁️ Hiện'}
                    </button>
                  </div>
                </div>

                <div className="adminRowActions" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {u.role !== 'admin' && (
                    u.is_locked ? (
                      <button
                        className="miniBtn"
                        style={{ background: '#ecfdf5', color: '#047857', padding: '8px 12px' }}
                        onClick={() => openLockModal(u, false)}
                      >
                        🔓 Mở khóa
                      </button>
                    ) : (
                      <button
                        className="miniBtn dangerBtn"
                        style={{ padding: '8px 12px' }}
                        onClick={() => openLockModal(u, true)}
                      >
                        🔒 Khóa TK
                      </button>
                    )
                  )}

                  {u.role !== 'admin' && (
                    <Link
                      to={`/admin/support?userId=${u.id}`}
                      className="miniBtn"
                      style={{ background: '#eff6ff', color: '#1d4ed8', padding: '8px 12px', textDecoration: 'none' }}
                    >
                      💬 Nhắn tin
                    </Link>
                  )}

                  <button
                    className="miniBtn"
                    style={{
                      background: u.role === 'admin' ? '#ecfdf5' : '#f1f5f9',
                      color: u.role === 'admin' ? '#047857' : '#334155',
                      padding: '8px 14px',
                      fontWeight: u.role === 'admin' ? 700 : 500,
                      border: u.role === 'admin' ? '1px solid #a7f3d0' : '1px solid transparent'
                    }}
                    onClick={() => openUserDetails(u)}
                  >
                    {u.role === 'admin' ? '🔑 Đổi mật khẩu' : 'Xem chi tiết & Lịch sử'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal Inspector: Xem toàn bộ thông tin tài khoản, mật khẩu, CCCD, lịch sử */}
      {inspectedUser && (() => {
        const target = inspectedUser.user || inspectedUser;
        const isAdmin = target.role === 'admin';

        return (
          <div className="overlay" onClick={() => setInspectedUser(null)}>
            <div
              className="modal"
              style={{ maxWidth: 880, width: '100%', padding: 28, maxHeight: '90vh', overflowY: 'auto' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modalHead" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {isAdmin ? (
                    <div style={{
                      width: 58,
                      height: 58,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 28,
                      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)',
                      flexShrink: 0
                    }}>
                      🛡️
                    </div>
                  ) : target.avatar_url ? (
                    <img
                      src={target.avatar_url}
                      alt="Avatar"
                      style={{ width: 58, height: 58, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                    />
                  ) : (
                    <div className="profileAvatar" style={{ width: 58, height: 58, fontSize: 24, margin: 0, flexShrink: 0 }}>
                      {(target.full_name || 'N').charAt(0)}
                    </div>
                  )}
                  <div>
                    <h2 style={{ fontSize: 22, margin: 0 }}>
                      {isAdmin ? 'Quản trị viên Hệ thống' : target.full_name}
                    </h2>
                    <span style={{ fontSize: 13, color: 'var(--muted)' }}>
                      {isAdmin ? (
                        <b style={{ color: '#047857' }}>🛡️ Tài khoản Quản trị viên tối cao (Duy nhất) · Email: {target.email}</b>
                      ) : (
                        <>ID: #{target.id} · Vai trò: <b>{target.role === 'worker' ? 'Người lao động' : 'Nhà tuyển dụng'}</b></>
                      )}
                    </span>
                  </div>
                </div>
                <button className="closeBtn" onClick={() => setInspectedUser(null)}>
                  <Icon name="close" />
                </button>
              </div>

              {inspectLoading ? (
                <div className="emptyState" style={{ padding: 40 }}>
                  <div className="loadingBar" />
                  <p>Đang tải chi tiết toàn bộ hồ sơ...</p>
                </div>
              ) : (
                <div style={{ marginTop: 20 }}>
                  {/* 1. KHỐI THÔNG TIN ĐĂNG NHẬP & MẬT KHẨU */}
                  <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: 18, marginBottom: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                      <span style={{ fontSize: 20 }}>🔐</span>
                      <div>
                        <b style={{ color: '#166534', fontSize: 16 }}>
                          {isAdmin ? 'Mục 1: Thông tin Đăng nhập & Đổi mật khẩu Quản trị viên' : '1. Thông tin Đăng nhập & Mật khẩu (Toàn quyền Admin)'}
                        </b>
                        <span style={{ display: 'block', fontSize: 12, color: '#15803d' }}>
                          {isAdmin
                            ? 'Admin duy nhất của hệ thống. Bạn có thể xem mật khẩu hiện tại hoặc nhập mật khẩu mới để đổi trực tiếp.'
                            : 'Admin có thể xem mật khẩu hiện tại hoặc trực tiếp đổi mật khẩu mới cho tài khoản này.'}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, background: '#fff', padding: 14, borderRadius: 8, border: '1px solid #dcfce7' }}>
                      <div>
                        <span style={{ fontSize: 12, color: 'var(--muted)', display: 'block' }}>Email đăng nhập:</span>
                        <b style={{ fontSize: 14, color: '#0f172a' }}>{target.email}</b>
                      </div>

                      <div>
                        <span style={{ fontSize: 12, color: 'var(--muted)', display: 'block' }}>Mật khẩu hiện tại:</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <code style={{ fontSize: 15, fontWeight: 700, color: '#047857', background: '#f1f5f9', padding: '2px 8px', borderRadius: 6 }}>
                            {showInspectorPassword
                              ? (target.raw_password || '123456')
                              : '••••••••'}
                          </code>
                          <button
                            type="button"
                            className="textBtn"
                            style={{ fontSize: 12 }}
                            onClick={() => setShowInspectorPassword(!showInspectorPassword)}
                          >
                            {showInspectorPassword ? 'Ẩn' : '👁️ Hiện'}
                          </button>
                        </div>
                      </div>

                      <div>
                        <span style={{ fontSize: 12, color: 'var(--muted)', display: 'block' }}>Ngày tạo tài khoản:</span>
                        <b style={{ fontSize: 13, color: '#475569' }}>
                          {new Date(target.created_at || Date.now()).toLocaleDateString('vi-VN')}
                        </b>
                      </div>
                    </div>

                    {/* Form đổi mật khẩu cho tài khoản này */}
                    <div style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#166534', whiteSpace: 'nowrap' }}>
                        Đổi mật khẩu mới:
                      </span>
                      <input
                        type="text"
                        placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)..."
                        value={newPasswordInput}
                        onChange={(e) => setNewPasswordInput(e.target.value)}
                        style={{ flex: 1, padding: '7px 12px', borderRadius: 8, border: '1px solid #86efac', fontSize: 13, background: '#fff' }}
                      />
                      <button
                        type="button"
                        className="primaryBtn"
                        disabled={changingPass || !newPasswordInput}
                        style={{ padding: '7px 14px', fontSize: 13, whiteSpace: 'nowrap', background: '#059669' }}
                        onClick={() => handleUpdatePassword(target.id)}
                      >
                        {changingPass ? 'Đang đổi...' : 'Cập nhật mật khẩu'}
                      </button>
                    </div>
                  </div>

                  {/* NẾU KHÔNG PHẢI TÀI KHOẢN ADMIN: HIỂN THỊ KHÓA TÀI KHOẢN, MỤC 2 (THÔNG TIN & CCCD) VÀ MỤC 3 (LỊCH SỬ HOẠT ĐỘNG) */}
                  {!isAdmin && (
                    <>
                      {/* TRẠNG THÁI TÀI KHOẢN & KHÓA / MỞ KHÓA TÀI KHOẢN */}
                      <div style={{
                        background: target.is_locked ? '#fef2f2' : '#f8fafc',
                        border: target.is_locked ? '1px solid #fecaca' : '1px solid var(--line)',
                        borderRadius: 12,
                        padding: 16,
                        marginBottom: 20,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 12
                      }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 18 }}>
                              {target.is_locked ? '🔒' : '🟢'}
                            </span>
                            <b style={{
                              fontSize: 15,
                              color: target.is_locked ? '#b91c1c' : '#15803d'
                            }}>
                              Trạng thái: {target.is_locked ? 'Tài khoản đang bị khóa' : 'Tài khoản đang hoạt động bình thường'}
                            </b>
                          </div>
                          {target.is_locked && (
                            <p style={{ margin: '4px 0 0 26px', fontSize: 13, color: '#991b1b' }}>
                              Lý do khóa: <b>{target.lock_reason || 'Vi phạm chính sách'}</b>
                            </p>
                          )}
                        </div>

                        <div>
                          {target.is_locked ? (
                            <button
                              type="button"
                              className="primaryBtn"
                              style={{ background: '#059669', borderColor: '#059669', padding: '8px 16px' }}
                              onClick={() => openLockModal(target, false)}
                            >
                              🔓 Mở khóa tài khoản này
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="primaryBtn dangerBtn"
                              style={{ padding: '8px 16px' }}
                              onClick={() => openLockModal(target, true)}
                            >
                              🔒 Khóa tài khoản này
                            </button>
                          )}
                        </div>
                      </div>

                      {/* 2. THÔNG TIN ĐỊNH DANH & CÁ NHÂN */}
                      <h3 style={{ fontSize: 16, marginBottom: 10 }}>2. Thông tin cá nhân & Giấy tờ</h3>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, background: '#f8fafc', padding: 14, borderRadius: 10 }}>
                        <div>
                          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Số điện thoại</span>
                          <b style={{ display: 'block', fontSize: 14 }}>{target.phone || 'Chưa cập nhật'}</b>
                        </div>
                        <div>
                          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Độ tuổi</span>
                          <b style={{ display: 'block', fontSize: 14 }}>{target.age || 'Chưa cập nhật'} tuổi</b>
                        </div>
                        <div>
                          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Địa chỉ</span>
                          <b style={{ display: 'block', fontSize: 14 }}>{target.worker_address || target.employer_address || target.address || 'Hà Nội'}</b>
                        </div>
                        <div>
                          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Trạng thái CCCD</span>
                          <b style={{ display: 'block', fontSize: 14, color: target.is_verified ? '#047857' : '#b45309' }}>
                            {target.is_verified ? 'Đã duyệt' : 'Chưa duyệt'}
                          </b>
                        </div>
                      </div>

                      {/* Điểm uy tín ViệcGần của người dùng */}
                      <div style={{
                        marginTop: 12,
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: 10,
                        padding: '12px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 12
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontSize: 20 }}>🏅</span>
                          <div>
                            <span style={{ fontSize: 12, color: '#64748b', display: 'block' }}>Điểm uy tín ViệcGần</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                              <ReputationBadge
                                score={target.reputation_score}
                                level={target.reputation_level}
                                isNew={Number(target.completed_jobs_count || 0) < 3}
                                size="medium"
                              />
                              <span style={{ fontSize: 12, color: '#475569' }}>
                                ({target.role === 'worker' ? `${target.completed_jobs_count || 0} ca hoàn thành` : `${target.total_jobs_posted || 0} tin đăng`})
                              </span>
                            </div>
                          </div>
                        </div>

                        {target.apply_locked_until && new Date(target.apply_locked_until) > new Date() && (
                          <div style={{
                            background: '#fef2f2',
                            color: '#b91c1c',
                            border: '1px solid #fecaca',
                            borderRadius: 8,
                            padding: '4px 10px',
                            fontSize: 12,
                            fontWeight: 600
                          }}>
                            ⛔ Đang bị khóa ứng tuyển đến {new Date(target.apply_locked_until).toLocaleDateString('vi-VN')}
                          </div>
                        )}
                      </div>

                      {/* 3. CĂN CƯỚC CÔNG DÂN 2 MẶT & ẢNH ĐẠI DIỆN */}
                      <div style={{ marginTop: 16 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 8 }}>
                          Căn cước công dân 2 mặt & Ảnh chân dung (áo có cổ):
                        </span>
                        <div className="cccdGrid">
                          {/* Chân dung */}
                          <div className="uploadCard">
                            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>👤 Chân dung (áo có cổ)</div>
                            {target.avatar_url ? (
                              <div
                                className="uploadPreviewBox"
                                onClick={() => setPreviewImage(target.avatar_url)}
                                style={{ cursor: 'pointer', height: 160 }}
                              >
                                <img src={target.avatar_url} alt="Chân dung" style={{ objectFit: 'cover' }} />
                              </div>
                            ) : (
                              <div style={{ padding: 20, color: 'var(--muted)', fontSize: 12 }}>Chưa có ảnh chân dung</div>
                            )}
                          </div>

                          {/* Mặt trước */}
                          <div className="uploadCard">
                            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>🪪 CCCD Mặt trước</div>
                            {target.id_card_front ? (
                              <div
                                className="uploadPreviewBox"
                                onClick={() => setPreviewImage(target.id_card_front)}
                                style={{ cursor: 'pointer', height: 160 }}
                              >
                                <img src={target.id_card_front} alt="Mặt trước" style={{ objectFit: 'contain' }} />
                              </div>
                            ) : (
                              <div style={{ padding: 20, color: 'var(--muted)', fontSize: 12 }}>Chưa có ảnh mặt trước</div>
                            )}
                          </div>

                          {/* Mặt sau */}
                          <div className="uploadCard">
                            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>🪪 CCCD Mặt sau</div>
                            {target.id_card_back ? (
                              <div
                                className="uploadPreviewBox"
                                onClick={() => setPreviewImage(target.id_card_back)}
                                style={{ cursor: 'pointer', height: 160 }}
                              >
                                <img src={target.id_card_back} alt="Mặt sau" style={{ objectFit: 'contain' }} />
                              </div>
                            ) : (
                              <div style={{ padding: 20, color: 'var(--muted)', fontSize: 12 }}>Chưa có ảnh mặt sau</div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* 4. TOÀN BỘ LỊCH SỬ HOẠT ĐỘNG */}
                      <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
                        <h3 style={{ fontSize: 16, marginBottom: 12 }}>3. Toàn bộ Lịch sử hoạt động trên hệ thống</h3>

                        {/* Lịch sử ứng tuyển nếu là worker */}
                        {inspectedUser.applications && (
                          <div style={{ marginBottom: 18 }}>
                            <b style={{ fontSize: 14, color: '#0f172a' }}>
                              Đơn ứng tuyển đã nộp ({inspectedUser.applications.length}):
                            </b>
                            {inspectedUser.applications.length === 0 ? (
                              <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>Chưa nộp đơn công việc nào.</p>
                            ) : (
                              <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
                                {inspectedUser.applications.map((app) => (
                                  <div key={app.id} style={{ padding: '10px 14px', background: '#f8fafc', borderRadius: 8, fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                      <b>{app.job_title || app.title}</b> · Cơ sở: {app.employer_name || app.company} (SĐT: {app.employer_phone || 'Chưa có'})
                                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                                        Ca: {app.shift} · Lương: {formatMoney(app.pay)}/ca · Ngày nộp: {new Date(app.created_at).toLocaleDateString('vi-VN')}
                                      </div>
                                    </div>
                                    <span className="status open">{app.status}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Lịch sử tin đăng nếu là employer */}
                        {inspectedUser.postedJobs && (
                          <div style={{ marginBottom: 18 }}>
                            <b style={{ fontSize: 14, color: '#0f172a' }}>
                              Tin tuyển dụng đã đăng ({inspectedUser.postedJobs.length}):
                            </b>
                            {inspectedUser.postedJobs.length === 0 ? (
                              <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>Chưa đăng tin tuyển dụng nào.</p>
                            ) : (
                              <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
                                {inspectedUser.postedJobs.map((job) => (
                                  <div key={job.id} style={{ padding: '10px 14px', background: '#f8fafc', borderRadius: 8, fontSize: 13, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                      <b>{job.title}</b> ({job.job_type}) · {job.location}
                                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                                        Lương: {formatMoney(job.pay)}/ca · Tuyển: {job.slots} người · Đã có: {job.applicant_count || 0} hồ sơ nộp
                                      </div>
                                    </div>
                                    <span className="status pending">{job.status}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Đánh giá */}
                        {inspectedUser.reviews && (
                          <div style={{ marginBottom: 16 }}>
                            <b style={{ fontSize: 14, color: '#0f172a' }}>
                              Đánh giá đã nhận ({inspectedUser.reviews.length}):
                            </b>
                            {inspectedUser.reviews.length === 0 ? (
                              <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>Chưa có đánh giá nào.</p>
                            ) : (
                              <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
                                {inspectedUser.reviews.map((rev) => (
                                  <div key={rev.id} style={{ padding: '10px 14px', background: '#f8fafc', borderRadius: 8, fontSize: 13 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                      <b>{rev.reviewer_name} ({rev.reviewer_role === 'employer' ? 'Nhà tuyển dụng' : 'Người lao động'})</b>
                                      <span style={{ color: '#f59e0b', fontWeight: 700 }}>{rev.rating} ★</span>
                                    </div>
                                    <p style={{ margin: 0, color: '#334155' }}>"{rev.comment}"</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Action duyệt CCCD trực tiếp: Phê duyệt 1 lần (đóng nút khi đã duyệt) & luôn mở nút từ chối nếu có khiếu nại */}
                      {(() => {
                        const isApproved = target.verification_status === 'approved' || Boolean(target.is_verified);
                        return (
                          <div style={{
                            marginTop: 20,
                            paddingTop: 16,
                            borderTop: '1px solid var(--line)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 10
                          }}>
                            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                              Trạng thái duyệt CCCD: <b style={{ color: isApproved ? '#047857' : target.verification_status === 'pending' ? '#b45309' : '#b91c1c' }}>
                                {isApproved ? '✓ Đã phê duyệt CCCD' : target.verification_status === 'pending' ? '⏳ Chờ phê duyệt CCCD' : '✕ Bị từ chối xác thực'}
                              </b>
                            </div>
                            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                              <button
                                className="outlineBtn"
                                style={{ color: '#b91c1c', borderColor: '#fca5a5' }}
                                onClick={() => verifyUser(target.id, 'rejected')}
                              >
                                {isApproved ? '✕ Từ chối / Thu hồi CCCD' : '✕ Từ chối CCCD'}
                              </button>
                              {isApproved ? (
                                <div
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    background: '#ecfdf5',
                                    color: '#047857',
                                    border: '1px solid #a7f3d0',
                                    padding: '7px 14px',
                                    borderRadius: 8,
                                    fontWeight: 700,
                                    fontSize: 13
                                  }}
                                >
                                  ✓ Đã phê duyệt hồ sơ
                                </div>
                              ) : (
                                <button
                                  className="primaryBtn"
                                  onClick={() => verifyUser(target.id, 'approved')}
                                >
                                  Phê duyệt CCCD ngay
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Modal Khóa / Mở khóa tài khoản */}
      {lockModal && (
        <div className="overlay" onClick={() => setLockModal(null)}>
          <div
            className="modal authModal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 520, width: '100%' }}
          >
            <button className="closeBtn" onClick={() => setLockModal(null)}>
              <Icon name="close" />
            </button>
            <div className="eyebrow small" style={{ color: lockModal.isLocked ? '#b91c1c' : '#059669' }}>
              {lockModal.isLocked ? 'KHÓA TÀI KHOẢN NGƯỜI DÙNG' : 'MỞ KHÓA TÀI KHOẢN'}
            </div>
            <h2 style={{ fontSize: 20, margin: '4px 0 8px 0' }}>
              {lockModal.isLocked ? 'Xác nhận khóa tài khoản' : 'Xác nhận mở khóa tài khoản'}
            </h2>
            <p style={{ margin: '0 0 16px 0', fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
              {lockModal.isLocked
                ? `Tài khoản "${lockModal.user.full_name}" (${lockModal.user.email}) sẽ bị đình chỉ và không thể đăng nhập vào hệ thống.`
                : `Khôi phục quyền truy cập bình thường cho tài khoản "${lockModal.user.full_name}" (${lockModal.user.email}).`}
            </p>

            {lockModal.isLocked ? (
              <div>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13 }}>
                  Chọn lý do khóa tài khoản:
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                  {[
                    'Vi phạm chính sách và điều khoản cộng đồng ViệcGần',
                    'Bùng ca làm việc nhiều lần không thông báo',
                    'Không thanh toán tiền lương hoặc tranh chấp công việc',
                    'Hồ sơ hoặc thông tin CCCD có dấu hiệu gian lận',
                    'Nhận nhiều phản hồi tiêu cực và khiếu nại nghiêm trọng',
                    'Khác (tự nhập lý do bên dưới)'
                  ].map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      className="outlineBtn"
                      style={{
                        textAlign: 'left',
                        fontSize: 12,
                        padding: '8px 12px',
                        borderRadius: 6,
                        border: lockReasonPreset === reason ? '2px solid #ef4444' : '1px solid var(--line)',
                        background: lockReasonPreset === reason ? '#fef2f2' : '#fff',
                        color: lockReasonPreset === reason ? '#b91c1c' : '#334155',
                        fontWeight: lockReasonPreset === reason ? 600 : 400
                      }}
                      onClick={() => {
                        setLockReasonPreset(reason);
                        if (reason !== 'Khác (tự nhập lý do bên dưới)') {
                          setLockReasonText(reason);
                        } else {
                          setLockReasonText('');
                        }
                      }}
                    >
                      {reason}
                    </button>
                  ))}
                </div>

                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13 }}>
                  Lý do chi tiết (sẽ gửi thông báo và hiển thị khi người dùng đăng nhập):
                </label>
                <textarea
                  rows={3}
                  value={lockReasonText}
                  onChange={(e) => setLockReasonText(e.target.value)}
                  placeholder="Nhập lý do cụ thể..."
                  style={{
                    width: '100%',
                    padding: 10,
                    borderRadius: 8,
                    border: '1px solid var(--line)',
                    fontSize: 13,
                    marginBottom: 16
                  }}
                />

                <div className="modalActions">
                  <button className="outlineBtn" onClick={() => setLockModal(null)}>
                    Hủy
                  </button>
                  <button
                    className="primaryBtn dangerBtn"
                    disabled={changingLock || !lockReasonText.trim()}
                    onClick={() => handleExecuteLock(lockModal.user.id, true, lockReasonText)}
                  >
                    {changingLock ? 'Đang xử lý...' : 'Xác nhận khóa tài khoản'}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {lockModal.user.lock_reason && (
                  <div
                    style={{
                      background: '#fef2f2',
                      padding: 12,
                      borderRadius: 8,
                      border: '1px solid #fecaca',
                      marginBottom: 14
                    }}
                  >
                    <span style={{ fontSize: 12, color: '#991b1b', display: 'block', fontWeight: 600 }}>
                      Lý do bị khóa trước đó:
                    </span>
                    <span style={{ fontSize: 13, color: '#b91c1c' }}>{lockModal.user.lock_reason}</span>
                  </div>
                )}

                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13 }}>
                  Ghi chú khi mở khóa (tùy chọn):
                </label>
                <input
                  type="text"
                  value={unlockNote}
                  onChange={(e) => setUnlockNote(e.target.value)}
                  placeholder="Ví dụ: Đã giải trình hợp lệ, mở lại quyền hoạt động"
                  style={{
                    width: '100%',
                    padding: 10,
                    borderRadius: 8,
                    border: '1px solid var(--line)',
                    fontSize: 13,
                    marginBottom: 16
                  }}
                />

                <div className="modalActions">
                  <button className="outlineBtn" onClick={() => setLockModal(null)}>
                    Hủy
                  </button>
                  <button
                    className="primaryBtn"
                    style={{ background: '#059669', borderColor: '#059669' }}
                    disabled={changingLock}
                    onClick={() => handleExecuteLock(lockModal.user.id, false, unlockNote)}
                  >
                    {changingLock ? 'Đang xử lý...' : 'Xác nhận mở khóa tài khoản'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal phóng to ảnh */}
      {previewImage && (
        <div className="overlay" onClick={() => setPreviewImage(null)}>
          <div style={{ maxWidth: '90vw', maxHeight: '90vh' }}>
            <img src={previewImage} alt="Phóng to" style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
          </div>
        </div>
      )}
    </div>
  );
}
