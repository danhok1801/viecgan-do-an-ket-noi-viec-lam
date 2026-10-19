import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';

const REJECTION_REASONS = [
  'Ảnh chụp CCCD bị mờ, lóa sáng hoặc mất góc',
  'Thiếu ảnh mặt sau Căn cước công dân',
  'Ảnh chân dung không khớp với khuôn mặt trên CCCD',
  'Ảnh chân dung không đúng quy chuẩn (yêu cầu áo có cổ, chụp rõ mặt)',
  'Thông tin họ tên hoặc số điện thoại không trùng khớp với giấy tờ',
  'Giấy tờ CCCD/CMND đã hết hạn sử dụng',
  'Nhận được khiếu nại về tài khoản / phát hiện thông tin gian dối'
];

export default function AdminVerification() {
  const { notify } = useAuth();
  const [verifications, setVerifications] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [busy, setBusy] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending'); // 'pending' | 'all' | 'approved' | 'rejected'
  const [rejectReason, setRejectReason] = useState(REJECTION_REASONS[0]);
  const [customNote, setCustomNote] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api('/admin/overview');
      const list = (res.verifications || []).filter((v) => v.role !== 'admin');
      setVerifications(list);

      // Tự chọn người đầu tiên đang pending nếu chưa có người chọn
      setSelectedUser((prev) => {
        if (prev) {
          return list.find((x) => x.id === prev.id) || list[0] || null;
        }
        return list.find((x) => (x.verification_status || x.status) === 'pending') || list[0] || null;
      });
    } catch (e) {
      notify?.(e.message || 'Lỗi khi tải danh sách xác thực.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const verify = async (id, status, reason = '') => {
    try {
      await api(`/admin/users/${id}/verification`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          note: status === 'rejected' ? reason : ''
        })
      });
      notify(status === 'approved' ? 'Đã duyệt xác thực CCCD thành công!' : 'Đã từ chối / thu hồi xác thực CCCD.');
      setShowRejectBox(false);
      setCustomNote('');

      // Tải lại và cập nhật hồ sơ
      const res = await api('/admin/overview');
      const list = (res.verifications || []).filter((v) => v.role !== 'admin');
      setVerifications(list);

      const updated = list.find((v) => v.id === id);
      if (statusFilter === 'pending') {
        const remainingPending = list.filter((v) => (v.verification_status || v.status) === 'pending' && v.id !== id);
        setSelectedUser(remainingPending[0] || updated || null);
      } else {
        setSelectedUser(updated || null);
      }
    } catch (e) {
      notify(e.message || 'Thao tác thất bại.');
    }
  };

  const filtered = verifications.filter((v) => {
    const s = v.verification_status || v.status;
    if (statusFilter === 'all') return true;
    return s === statusFilter;
  });

  const pendingCount = verifications.filter((v) => (v.verification_status || v.status) === 'pending').length;
  const approvedCount = verifications.filter((v) => (v.verification_status || v.status) === 'approved').length;
  const rejectedCount = verifications.filter((v) => (v.verification_status || v.status) === 'rejected').length;

  return (
    <div>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small">HỆ THỐNG XÁC THỰC DANH TÍNH</div>
          <h1>Duyệt Căn cước công dân & Ảnh chân dung</h1>
          <p>Đối chiếu ảnh chân dung (yêu cầu áo có cổ) với 2 mặt Căn cước công dân của Người lao động và Nhà tuyển dụng.</p>
        </div>
      </div>

      {/* Tabs lọc */}
      <div className="adminTabs" style={{ marginTop: 16, marginBottom: 16 }}>
        <button
          type="button"
          className={statusFilter === 'pending' ? 'selected' : ''}
          onClick={() => setStatusFilter('pending')}
        >
          Chờ duyệt ({pendingCount})
        </button>
        <button
          type="button"
          className={statusFilter === 'approved' ? 'selected' : ''}
          onClick={() => setStatusFilter('approved')}
        >
          Đã duyệt ({approvedCount})
        </button>
        <button
          type="button"
          className={statusFilter === 'rejected' ? 'selected' : ''}
          onClick={() => setStatusFilter('rejected')}
        >
          Đã từ chối ({rejectedCount})
        </button>
        <button
          type="button"
          className={statusFilter === 'all' ? 'selected' : ''}
          onClick={() => setStatusFilter('all')}
        >
          Tất cả ({verifications.length})
        </button>
      </div>

      {busy ? (
        <div className="emptyState">
          <div className="loadingBar" />
          <p>Đang tải hàng đợi duyệt CCCD...</p>
        </div>
      ) : verifications.length === 0 ? (
        <div className="emptyState panel">
          <span style={{ fontSize: 32 }}>✓</span>
          <b>Không có yêu cầu xác minh CCCD nào.</b>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: 24, alignItems: 'start' }}>
          {/* Cột trái: Danh sách hàng đợi */}
          <section className="panel" style={{ padding: 14, maxHeight: 'calc(100vh - 200px)', overflowY: 'auto' }}>
            <div style={{ padding: '4px 8px 12px', borderBottom: '1px solid var(--line)', fontSize: 13, color: 'var(--muted)', fontWeight: 600 }}>
              HÀNG ĐỢI XÉT DUYỆT ({filtered.length})
            </div>

            {filtered.length === 0 ? (
              <div className="emptyState" style={{ padding: 24 }}>Không có hồ sơ trong mục này.</div>
            ) : (
              filtered.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedUser(item);
                    setShowRejectBox(false);
                  }}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    cursor: 'pointer',
                    background: selectedUser?.id === item.id ? '#edf7f4' : 'transparent',
                    border: selectedUser?.id === item.id ? '1px solid #94cfc7' : '1px solid transparent',
                    marginBottom: 6,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    transition: '0.15s'
                  }}
                >
                  <div className="profileAvatar smallAvatar" style={{ margin: 0, overflow: 'hidden' }}>
                    {item.avatar_url ? (
                      <img src={item.avatar_url} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      (item.full_name || 'N').charAt(0)
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <b style={{ fontSize: 14, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        {item.full_name}
                      </b>
                      <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 6, background: item.role === 'employer' ? '#e0f2fe' : '#f1f5f9', color: item.role === 'employer' ? '#0369a1' : '#475569', fontWeight: 600 }}>
                        {item.role === 'employer' ? 'Nhà tuyển dụng' : 'Người lao động'}
                      </span>
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginTop: 2 }}>
                      {item.business_name ? `${item.business_name} · ` : ''}SĐT: {item.phone || 'Chưa có'}
                    </span>
                  </div>
                  <span
                    className={`status ${
                      (item.verification_status || item.status) === 'approved' ? 'open' : (item.verification_status || item.status) === 'pending' ? 'pending' : 'danger'
                    }`}
                    style={{ fontSize: 11 }}
                  >
                    {(item.verification_status || item.status) === 'pending' ? 'Chờ duyệt' : (item.verification_status || item.status) === 'approved' ? 'Đã duyệt' : 'Từ chối'}
                  </span>
                </div>
              ))
            )}
          </section>

          {/* Cột phải: Ngăn chi tiết đối chiếu ảnh */}
          {selectedUser ? (
            <section className="panel" style={{ padding: 24 }}>
              <div className="panelHead" style={{ marginBottom: 20 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h2 style={{ fontSize: 20, margin: 0 }}>Hồ sơ: {selectedUser.full_name}</h2>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 8, background: selectedUser.role === 'employer' ? '#e0f2fe' : '#dcfce7', color: selectedUser.role === 'employer' ? '#0369a1' : '#15803d', fontWeight: 700 }}>
                      {selectedUser.role === 'employer' ? '🏢 Nhà tuyển dụng' : '👷 Người lao động'}
                    </span>
                  </div>
                  <p style={{ marginTop: 6 }}>
                    {selectedUser.business_name && <span>Cơ sở: <b>{selectedUser.business_name}</b> · </span>}
                    Email: <b>{selectedUser.email}</b> · SĐT: <b>{selectedUser.phone || 'Chưa có'}</b> · Độ tuổi: <b>{selectedUser.age ? `${selectedUser.age} tuổi` : 'Chưa có'}</b>
                  </p>
                </div>
                <span
                  className={`status ${
                    (selectedUser.verification_status || selectedUser.status) === 'approved' ? 'open' : (selectedUser.verification_status || selectedUser.status) === 'pending' ? 'pending' : 'danger'
                  }`}
                  style={{ fontSize: 13, padding: '6px 14px' }}
                >
                  {(selectedUser.verification_status || selectedUser.status) === 'pending' ? '⏳ Đang chờ xét duyệt' : (selectedUser.verification_status || selectedUser.status) === 'approved' ? '✓ Đã duyệt thành công' : '✕ Bị từ chối'}
                </span>
              </div>

              {/* Ngăn ảnh đối chiếu: 4 ảnh nếu là Nhà tuyển dụng (kèm ảnh quán), 3 ảnh nếu là Người lao động */}
              <div style={{ display: 'grid', gridTemplateColumns: selectedUser.role === 'employer' ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)', gap: 14 }}>
                {/* 1. Ảnh chân dung áo có cổ */}
                <div className="uploadCard" style={{ padding: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: '#0f766e' }}>
                    👔 Chân dung (áo có cổ)
                  </div>
                  {selectedUser.avatar_url ? (
                    <div
                      className="uploadPreviewBox"
                      style={{ cursor: 'pointer', height: 180 }}
                      onClick={() => setPreviewImage(selectedUser.avatar_url)}
                      title="Nhấp để phóng to"
                    >
                      <img src={selectedUser.avatar_url} alt="Chân dung" style={{ objectFit: 'cover', width: '100%', height: '100%' }} />
                    </div>
                  ) : (
                    <div style={{ height: 180, display: 'grid', placeItems: 'center', background: '#f8fafc', color: 'var(--muted)', fontSize: 12 }}>
                      Chưa tải ảnh chân dung
                    </div>
                  )}
                  <small style={{ color: '#0f766e', fontSize: 11, display: 'block', marginTop: 6, textAlign: 'center' }}>
                    ✓ Áo có cổ lịch sự đối chiếu CCCD
                  </small>
                </div>

                {/* 2. Ảnh quán / cơ sở kinh doanh (Nếu là Nhà tuyển dụng) */}
                {selectedUser.role === 'employer' && (
                  <div className="uploadCard" style={{ padding: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: '#d97706' }}>
                      🏪 Ảnh quán / Cơ sở trên web
                    </div>
                    {selectedUser.business_photo ? (
                      <div
                        className="uploadPreviewBox"
                        style={{ cursor: 'pointer', height: 180 }}
                        onClick={() => setPreviewImage(selectedUser.business_photo)}
                        title="Nhấp để phóng to"
                      >
                        <img src={selectedUser.business_photo} alt="Ảnh quán" style={{ objectFit: 'cover', width: '100%', height: '100%' }} />
                      </div>
                    ) : (
                      <div style={{ height: 180, display: 'grid', placeItems: 'center', background: '#f8fafc', color: 'var(--muted)', fontSize: 12 }}>
                        Chưa tải ảnh quán
                      </div>
                    )}
                    <small style={{ color: '#d97706', fontSize: 11, display: 'block', marginTop: 6, textAlign: 'center' }}>
                      ✓ Hiển thị đại diện trên website
                    </small>
                  </div>
                )}

                {/* 3. CCCD Mặt trước */}
                <div className="uploadCard" style={{ padding: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: '#334155' }}>
                    🪪 CCCD Mặt trước
                  </div>
                  {selectedUser.id_card_front ? (
                    <div
                      className="uploadPreviewBox"
                      style={{ cursor: 'pointer', height: 180 }}
                      onClick={() => setPreviewImage(selectedUser.id_card_front)}
                      title="Nhấp để phóng to"
                    >
                      <img src={selectedUser.id_card_front} alt="CCCD Mặt trước" style={{ objectFit: 'contain', width: '100%', height: '100%' }} />
                    </div>
                  ) : (
                    <div style={{ height: 180, display: 'grid', placeItems: 'center', background: '#f8fafc', color: 'var(--muted)', fontSize: 12 }}>
                      Chưa tải ảnh mặt trước
                    </div>
                  )}
                  <small style={{ color: 'var(--muted)', fontSize: 11, display: 'block', marginTop: 6, textAlign: 'center' }}>
                    Đối chiếu họ tên, số thẻ, ảnh thẻ
                  </small>
                </div>

                {/* 4. CCCD Mặt sau */}
                <div className="uploadCard" style={{ padding: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: '#334155' }}>
                    🪪 CCCD Mặt sau
                  </div>
                  {selectedUser.id_card_back ? (
                    <div
                      className="uploadPreviewBox"
                      style={{ cursor: 'pointer', height: 180 }}
                      onClick={() => setPreviewImage(selectedUser.id_card_back)}
                      title="Nhấp để phóng to"
                    >
                      <img src={selectedUser.id_card_back} alt="CCCD Mặt sau" style={{ objectFit: 'contain', width: '100%', height: '100%' }} />
                    </div>
                  ) : (
                    <div style={{ height: 180, display: 'grid', placeItems: 'center', background: '#f8fafc', color: 'var(--muted)', fontSize: 12 }}>
                      Chưa tải ảnh mặt sau
                    </div>
                  )}
                  <small style={{ color: 'var(--muted)', fontSize: 11, display: 'block', marginTop: 6, textAlign: 'center' }}>
                    Đặc điểm nhận dạng & ngày cấp
                  </small>
                </div>
              </div>

              {/* Nút hành động */}
              {(() => {
                const isApproved = (selectedUser.verification_status || selectedUser.status) === 'approved' || Boolean(selectedUser.is_verified);

                return (
                  <div
                    style={{
                      marginTop: 24,
                      paddingTop: 18,
                      borderTop: '1px solid var(--line)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12
                    }}
                  >
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                      Ghi chú hiện tại: <b style={{ color: isApproved ? '#047857' : selectedUser.verification_note ? '#b91c1c' : 'inherit' }}>
                        {selectedUser.verification_note || (isApproved ? 'Hồ sơ hợp lệ, đã duyệt xác thực thành công' : 'Không có')}
                      </b>
                    </div>

                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      {/* Nút từ chối xác thực luôn luôn hiển thị: Cho phép Admin thu hồi/từ chối khi có khiếu nại về sau */}
                      <button
                        type="button"
                        className="outlineBtn"
                        style={{ color: '#b91c1c', borderColor: '#fca5a5' }}
                        onClick={() => setShowRejectBox(!showRejectBox)}
                      >
                        {isApproved ? '✕ Từ chối / Thu hồi xác thực' : '✕ Từ chối xác thực'}
                      </button>

                      {/* Khi đã duyệt thành công: ĐÓNG nút Phê duyệt, chỉ hiển thị trạng thái đã duyệt */}
                      {isApproved ? (
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            background: '#ecfdf5',
                            color: '#047857',
                            border: '1px solid #a7f3d0',
                            padding: '9px 18px',
                            borderRadius: 8,
                            fontWeight: 700,
                            fontSize: 13
                          }}
                        >
                          <span>✓</span> Đã phê duyệt hồ sơ
                        </div>
                      ) : (
                        /* Chưa duyệt hoặc bị từ chối: Nút Phê duyệt hiển thị để Admin duyệt 1 lần */
                        <button
                          type="button"
                          className="primaryBtn"
                          style={{ background: '#0f766e', padding: '10px 20px', fontSize: 14 }}
                          onClick={() => verify(selectedUser.id, 'approved')}
                        >
                          ✓ Phê duyệt hồ sơ này
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Hộp chọn lý do từ chối nếu bấm từ chối */}
              {showRejectBox && (
                <div
                  style={{
                    marginTop: 18,
                    padding: 16,
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: 12
                  }}
                >
                  <b style={{ color: '#991b1b', fontSize: 14, display: 'block', marginBottom: 8 }}>
                    {((selectedUser.verification_status || selectedUser.status) === 'approved' || selectedUser.is_verified)
                      ? 'Chọn lý do thu hồi / từ chối xác thực tài khoản này:'
                      : 'Chọn lý do từ chối yêu cầu xác thực:'}
                  </b>

                  <select
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #f87171', background: '#fff', fontSize: 13 }}
                  >
                    {REJECTION_REASONS.map((r, i) => (
                      <option key={i} value={r}>{r}</option>
                    ))}
                  </select>

                  <input
                    placeholder="Ghi chú thêm cho người dùng (ví dụ: Tiếp nhận khiếu nại từ khách hàng...)..."
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    style={{ width: '100%', marginTop: 8, padding: '8px 12px', borderRadius: 8, border: '1px solid #f87171', fontSize: 13 }}
                  />

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                    <button type="button" className="textBtn" onClick={() => setShowRejectBox(false)}>
                      Hủy bỏ
                    </button>
                    <button
                      type="button"
                      className="primaryBtn"
                      style={{ background: '#b91c1c' }}
                      onClick={() => {
                        const finalReason = customNote.trim()
                          ? `${rejectReason}. Ghi chú: ${customNote.trim()}`
                          : rejectReason;
                        verify(selectedUser.id, 'rejected', finalReason);
                      }}
                    >
                      Xác nhận gửi từ chối
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <div className="panel emptyState">Chọn một hồ sơ bên trái để xem chi tiết đối chiếu.</div>
          )}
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
