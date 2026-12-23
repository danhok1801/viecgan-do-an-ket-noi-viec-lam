import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import Icon from '../../components/Icon';
import { ProfileModal } from '../../components/FormModals';
import ReputationBadge from '../../components/ReputationBadge';
import { ShieldCheck, AlertTriangle, RefreshCw, Send, DollarSign, Clock } from 'lucide-react';

const formatRuleName = (ev) => {
  if (ev.rule_name && !ev.rule_name.includes('?')) return ev.rule_name;
  const fallbacks = {
    'BR-REP-01': 'Hoàn thành ca làm việc',
    'BR-REP-02': `Được đánh giá ${ev.rule_tier} sao`,
    'BR-REP-03': 'Hủy ca sau khi được nhận',
    'BR-REP-04': 'Bùng ca không đến làm',
    'BR-REP-05': 'Đến đúng giờ (Check-in)',
    'BR-REP-06': 'Vi phạm nội quy hệ thống',
    'BR-REP-07': 'Xác nhận hoàn thành ca đúng hạn',
    'BR-REP-08': 'Trả tiền công đúng hạn',
    'BR-REP-09': 'Hủy ca đã nhận người',
    'BR-REP-10': 'Chậm trả tiền công hoặc thiếu lương',
    'BR-REP-11': 'Thu phí trái phép hoặc tin sai sự thật',
    'BR-REP-12': 'Báo vắng mặt sai sự thật',
    'BR-REP-13': 'Quên xác nhận hoàn thành ca',
    'BR-REP-14': 'Phục hồi điểm sau 30 ngày',
    'BR-REP-16': 'Điểm khởi đầu sau khi duyệt CCCD',
    'BR-REP-17': 'Gỡ phạt / Hoàn điểm kháng nghị'
  };
  return fallbacks[ev.rule_code] || ev.rule_name || ev.rule_code;
};

const formatReason = (reason) => {
  if (!reason) return '—';
  return reason.replace(/\(?\?+.*tr\?+n.*\)?/gi, '(đã áp trần cộng điểm)');
};

export default function EmployerProfile() {
  const { user, setUser, notify, loadMe } = useAuth();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  // Dữ liệu uy tín NTD
  const [repSummary, setRepSummary] = useState(null);
  const [repLedger, setRepLedger] = useState([]);
  const [repLoading, setRepLoading] = useState(true);

  // Modal Kháng nghị
  const [selectedEventForAppeal, setSelectedEventForAppeal] = useState(null);
  const [appealReason, setAppealReason] = useState('');
  const [appealSubmitting, setAppealSubmitting] = useState(false);

  const fetchReputation = async () => {
    try {
      setRepLoading(true);
      const res = await api('/me/reputation');
      if (res) {
        setRepSummary(res.summary);
        setRepLedger(res.ledger || []);
      }
    } catch (err) {
      console.warn('Lỗi tải dữ liệu uy tín NTD:', err.message);
    } finally {
      setRepLoading(false);
    }
  };

  useEffect(() => {
    fetchReputation();
  }, []);

  const handleOpenAppealModal = (event) => {
    setSelectedEventForAppeal(event);
    setAppealReason('');
  };

  const handleSubmitAppeal = async (e) => {
    e.preventDefault();
    if (!selectedEventForAppeal || !appealReason.trim()) return;

    try {
      setAppealSubmitting(true);
      const res = await api('/reputation/appeals', {
        method: 'POST',
        body: JSON.stringify({
          eventId: selectedEventForAppeal.id,
          reason: appealReason.trim()
        })
      });
      notify(res.message || 'Đã gửi kháng nghị thành công!');
      setSelectedEventForAppeal(null);
      await fetchReputation();
      await loadMe();
    } catch (err) {
      notify(err.message || 'Không thể gửi kháng nghị.');
    } finally {
      setAppealSubmitting(false);
    }
  };

  const isVerified = user?.verification_status === 'approved' || user?.is_verified;
  const isPending = user?.verification_status === 'pending';

  return (
    <div className="container page" style={{ paddingTop: 20, paddingBottom: 60 }}>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small">THÔNG TIN CƠ SỞ & ĐIỂM UY TÍN</div>
          <h1>Hồ sơ nhà tuyển dụng</h1>
          <p>Duy trì điểm uy tín cao (mức Giỏi) và tỷ lệ trả công đúng hạn giúp tin đăng của bạn thu hút nhiều ứng viên tốt nhất.</p>
        </div>
      </div>

      {/* THẺ ĐIỂM UY TÍN NHÀ TUYỂN DỤNG NỔI BẬT */}
      <section
        style={{
          marginTop: 20,
          background: 'linear-gradient(135deg, #0f766e 0%, #115e59 100%)',
          borderRadius: 16,
          padding: '24px',
          color: '#ffffff',
          boxShadow: '0 8px 24px rgba(15, 118, 110, 0.2)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <span style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#99f6e4', fontWeight: 600 }}>
              HỆ THỐNG ĐIỂM UY TÍN VIỆCGẦN
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 6, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: 32, margin: 0, fontWeight: 800, color: '#ffffff' }}>
                {repSummary?.score !== null && repSummary?.score !== undefined ? Number(repSummary.score).toFixed(1) : 'Chưa cấp'}
                <span style={{ fontSize: 18, fontWeight: 500, color: '#ccfbf1' }}> / 100</span>
              </h2>
              <ReputationBadge
                score={repSummary?.score}
                level={repSummary?.level}
                isNew={false}
                size="lg"
                showScore={false}
              />
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 14, color: '#e6fffa', maxWidth: 520 }}>
              {repSummary?.level === 'gioi'
                ? '🌟 Bạn thuộc nhóm Nhà tuyển dụng Giỏi! Tin đăng của bạn được gắn huy hiệu uy tín cao và thu hút ứng viên nộp đơn sớm nhất.'
                : repSummary?.level === 'kha'
                ? '✨ Uy tín mức Khá. Xác nhận hoàn thành và trả công đúng hạn cho người lao động để nâng lên mức Giỏi (≥ 70 điểm).'
                : repSummary?.level === 'yeu'
                ? '⚠️ Uy tín mức Yếu (< 30 điểm). Theo quy chế, NTD mức Yếu chỉ được mở tối đa 1 tin tuyển dụng cùng lúc.'
                : '🪪 Hồ sơ đang chờ duyệt định danh để cấp 80 điểm uy tín khởi đầu.'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {/* Tỷ lệ trả công đúng hạn */}
            <div style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(8px)', borderRadius: 12, padding: '12px 18px', textAlign: 'center', minWidth: 120 }}>
              <span style={{ fontSize: 12, color: '#ccfbf1', display: 'block' }}>Trả công đúng hạn</span>
              <b style={{ fontSize: 20, color: '#ffffff' }}>
                {repSummary?.onTimePayRate !== null && repSummary?.onTimePayRate !== undefined ? `${repSummary.onTimePayRate}%` : '100%'}
              </b>
            </div>

            {/* Số tin đã đăng */}
            <div style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(8px)', borderRadius: 12, padding: '12px 18px', textAlign: 'center', minWidth: 100 }}>
              <span style={{ fontSize: 12, color: '#ccfbf1', display: 'block' }}>Tin đã đăng</span>
              <b style={{ fontSize: 20, color: '#ffffff' }}>
                {user?.total_jobs_posted || 0} tin
              </b>
            </div>

            {/* Đánh giá sao */}
            <div style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(8px)', borderRadius: 12, padding: '12px 18px', textAlign: 'center', minWidth: 100 }}>
              <span style={{ fontSize: 12, color: '#ccfbf1', display: 'block' }}>Đánh giá</span>
              <b style={{ fontSize: 20, color: '#ffffff' }}>
                {user?.employer_rating || 5.0} ★
              </b>
            </div>
          </div>
        </div>
      </section>

      <div className="dashboardGrid" style={{ marginTop: 24 }}>
        {/* Cột trái: Thông tin cơ sở & Các ảnh hồ sơ */}
        <section className="panel">
          <div className="panelHead">
            <div>
              <h2>Thông tin cơ sở & Liên hệ</h2>
              <p>Chi tiết hiển thị trên các tin tuyển dụng của bạn.</p>
            </div>
            <button className="primaryBtn" onClick={() => setShowProfileModal(true)}>
              Chỉnh sửa hồ sơ
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginTop: 16 }}>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Tên cơ sở / Đơn vị ✏️</span>
              <b style={{ fontSize: 16, color: '#0f172a' }}>{user?.business_name || user?.company_name || user?.full_name || 'Chưa cập nhật'}</b>
              <span style={{ display: 'block', fontSize: 11, color: '#0f766e', marginTop: 2 }}>Có thể chỉnh sửa</span>
            </div>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Người đại diện pháp lý (Họ tên) 🔒</span>
              <b style={{ fontSize: 16, color: '#0f172a' }}>{user?.full_name || 'Chưa cập nhật'}</b>
              <span style={{ display: 'block', fontSize: 11, color: '#0f766e', marginTop: 2 }}>Định danh theo CCCD</span>
            </div>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Số điện thoại liên hệ 🔒</span>
              <b style={{ fontSize: 16, color: '#0f172a' }}>{user?.phone || 'Chưa cập nhật'}</b>
              <span style={{ display: 'block', fontSize: 11, color: '#0f766e', marginTop: 2 }}>Cố định theo đăng ký</span>
            </div>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Địa chỉ Email</span>
              <b style={{ fontSize: 16, color: '#0f172a' }}>{user?.email || 'Chưa cập nhật'}</b>
            </div>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Độ tuổi người đại diện 🔒</span>
              <b style={{ fontSize: 16, color: '#0f172a' }}>{user?.age ? `${user.age} tuổi` : 'Chưa cập nhật'}</b>
              <span style={{ display: 'block', fontSize: 11, color: '#0f766e', marginTop: 2 }}>Cố định theo CCCD</span>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Địa chỉ trụ sở / Cơ sở kinh doanh 🔒</span>
              <b style={{ fontSize: 15, color: '#0f172a' }}>{user?.business_address || user?.address || 'Chưa cập nhật'}</b>
              <span style={{ display: 'block', fontSize: 11, color: '#0f766e', marginTop: 2 }}>Cố định theo hồ sơ đăng ký</span>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Mô tả ngắn về cơ sở ✏️</span>
              <p style={{ marginTop: 4, fontSize: 14, color: '#334155', lineHeight: 1.6 }}>
                {user?.description || user?.company_description || 'Cơ sở kinh doanh hoạt động tại Hà Nội, cung cấp các ca làm việc ngắn hạn công bằng, thanh toán sòng phẳng.'}
              </p>
            </div>
          </div>

          {/* KHU VỰC HỒ SƠ ẢNH ĐÃ NỘP */}
          <div style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid var(--line)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 8 }}>
              <h3 style={{ fontSize: 16, margin: 0 }}>📸 Hồ sơ hình ảnh & Định danh pháp lý</h3>
              <span style={{ fontSize: 12, color: '#64748b', background: '#f1f5f9', padding: '4px 8px', borderRadius: 6 }}>
                🔒 Ảnh định danh & CCCD cố định theo đăng ký
              </span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>
              Ảnh chân dung áo có cổ dùng làm ảnh đại diện hồ sơ; Ảnh cơ sở dùng hiển thị trên tin tuyển dụng.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
              <div className="uploadCard">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: '#0f766e' }}>👔 Ảnh đại diện (Áo có cổ) 🔒</div>
                {user?.avatar_url ? (
                  <div className="uploadPreviewBox" onClick={() => setPreviewImage(user.avatar_url)} style={{ cursor: 'pointer' }}>
                    <img src={user.avatar_url} alt="Ảnh áo có cổ" style={{ objectFit: 'cover' }} />
                  </div>
                ) : (
                  <div style={{ padding: '24px 0', color: 'var(--muted)', fontSize: 13 }}>Chưa tải ảnh chân dung</div>
                )}
              </div>

              <div className="uploadCard">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: '#d97706' }}>🏪 Ảnh cơ sở / Cửa hàng ✏️</div>
                {user?.employer_business_photo || user?.business_photo ? (
                  <div className="uploadPreviewBox" onClick={() => setPreviewImage(user.employer_business_photo || user.business_photo)} style={{ cursor: 'pointer' }}>
                    <img src={user.employer_business_photo || user.business_photo} alt="Ảnh cơ sở" style={{ objectFit: 'cover' }} />
                  </div>
                ) : (
                  <div style={{ padding: '24px 0', color: 'var(--muted)', fontSize: 13 }}>Chưa tải ảnh cơ sở</div>
                )}
              </div>

              <div className="uploadCard">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>🪪 CCCD Mặt trước 🔒</div>
                {user?.id_card_front ? (
                  <div className="uploadPreviewBox" onClick={() => setPreviewImage(user.id_card_front)} style={{ cursor: 'pointer' }}>
                    <img src={user.id_card_front} alt="CCCD Mặt trước" />
                  </div>
                ) : (
                  <div style={{ padding: '24px 0', color: 'var(--muted)', fontSize: 13 }}>Chưa tải ảnh</div>
                )}
              </div>

              <div className="uploadCard">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>🪪 CCCD Mặt sau 🔒</div>
                {user?.id_card_back ? (
                  <div className="uploadPreviewBox" onClick={() => setPreviewImage(user.id_card_back)} style={{ cursor: 'pointer' }}>
                    <img src={user.id_card_back} alt="CCCD Mặt sau" />
                  </div>
                ) : (
                  <div style={{ padding: '24px 0', color: 'var(--muted)', fontSize: 13 }}>Chưa tải ảnh</div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Cột phải: Thẻ tóm tắt & Trạng thái duyệt */}
        <aside className="panel profilePanel">
          <div style={{ position: 'relative', width: 96, height: 96, margin: '0 auto 12px' }}>
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt="Avatar"
                className="profileAvatar"
                style={{
                  objectFit: 'cover',
                  width: 96,
                  height: 96,
                  borderRadius: '50%',
                  border: '3px solid #0f766e',
                  boxShadow: '0 4px 14px rgba(15, 118, 110, 0.25)'
                }}
              />
            ) : (
              <div className="profileAvatar" style={{ width: 96, height: 96, fontSize: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                👔
              </div>
            )}
          </div>

          <h3 style={{ fontSize: 18, color: '#0f172a' }}>{user?.full_name || 'Người đại diện'}</h3>
          <p style={{ fontSize: 13, color: '#0f766e', fontWeight: 600, margin: '2px 0 6px' }}>
            {user?.business_name || user?.company_name || 'Cơ sở kinh doanh'}
          </p>

          <div style={{ margin: '8px 0 12px' }}>
            <ReputationBadge score={user?.reputation_score} level={user?.reputation_level} size="md" />
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: isVerified ? '#ecfdf5' : isPending ? '#fffbeb' : '#f8fafc',
              border: `1px solid ${isVerified ? '#a7f3d0' : isPending ? '#fde68a' : '#e2e8f0'}`,
              textAlign: 'left',
              marginTop: 10
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14 }}>
              <Icon name="shield" size={18} />
              <span>
                {isVerified
                  ? 'Đã duyệt hồ sơ & Cấp 80 điểm'
                  : isPending
                  ? 'Đang chờ Admin duyệt hồ sơ'
                  : 'Chưa xác thực hồ sơ'}
              </span>
            </div>
            <p style={{ fontSize: 12, color: 'var(--muted)', margin: '6px 0 0', lineHeight: 1.5 }}>
              {isVerified
                ? 'Hồ sơ đã được phê duyệt và được cấp điểm uy tín chuẩn để đăng tuyển ca làm.'
                : isPending
                ? 'Admin đang kiểm tra thông tin đối chiếu với CCCD của bạn.'
                : 'Vui lòng hoàn tất thông tin để được duyệt tài khoản.'}
            </p>
          </div>

          <button
            className="outlineBtn full"
            onClick={() => setShowProfileModal(true)}
            style={{ marginTop: 16 }}
          >
            Chỉnh sửa thông tin cơ sở
          </button>
        </aside>
      </div>

      {/* LỊCH SỬ ĐIỂM UY TÍN */}
      <section className="panel" style={{ marginTop: 24 }}>
        <div className="panelHead" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>Lịch sử điểm uy tín</h2>
            <p>Hệ thống ghi nhận minh bạch mọi biến động điểm của nhà tuyển dụng. Bạn có thể gửi kháng nghị cho các dòng trừ điểm trong vòng 7 ngày.</p>
          </div>
          <button className="textBtn" onClick={fetchReputation} disabled={repLoading} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <RefreshCw size={14} className={repLoading ? 'animate-spin' : ''} /> Làm mới
          </button>
        </div>

        {repLoading ? (
          <div style={{ padding: '30px 0', textAlign: 'center', color: 'var(--muted)' }}>Đang tải lịch sử điểm...</div>
        ) : repLedger.length === 0 ? (
          <div style={{ padding: '30px 0', textAlign: 'center', color: 'var(--muted)' }}>
            Chưa có biến động điểm uy tín nào được ghi nhận.
          </div>
        ) : (
          <div style={{ overflowX: 'auto', marginTop: 12 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#64748b' }}>
                  <th style={{ padding: '10px 12px' }}>Thời gian</th>
                  <th style={{ padding: '10px 12px' }}>Quy tắc / Sự kiện</th>
                  <th style={{ padding: '10px 12px', textAlign: 'center' }}>Điểm</th>
                  <th style={{ padding: '10px 12px', textAlign: 'center' }}>Sau biến động</th>
                  <th style={{ padding: '10px 12px' }}>Lý do / Ghi chú</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Thao tác / Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {repLedger.map((ev) => {
                  const isPos = ev.delta > 0;
                  const isNeg = ev.delta < 0;
                  return (
                    <tr key={ev.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px', whiteSpace: 'nowrap', color: '#64748b' }}>
                        {new Date(ev.created_at).toLocaleDateString('vi-VN')} {new Date(ev.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td style={{ padding: '12px', minWidth: 220 }}>
                        <div style={{ color: '#0f172a', fontWeight: 600, fontSize: 13, lineHeight: 1.4 }}>
                          {formatRuleName(ev)}
                        </div>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 2,
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontWeight: 700,
                            background: isPos ? '#dcfce7' : isNeg ? '#fee2e2' : '#f1f5f9',
                            color: isPos ? '#15803d' : isNeg ? '#b91c1c' : '#475569'
                          }}
                        >
                          {isPos ? `+${ev.delta}` : ev.delta}
                        </span>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center', fontWeight: 600 }}>
                        {Number(ev.score_after).toFixed(1)}
                      </td>
                      <td style={{ padding: '12px', maxWidth: 300, color: '#334155', fontSize: 13, lineHeight: 1.5, wordBreak: 'break-word' }}>
                        {formatReason(ev.reason)}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {ev.appeal_id ? (
                          <span
                            style={{
                              fontSize: 12,
                              padding: '3px 8px',
                              borderRadius: 6,
                              fontWeight: 600,
                              background: ev.appeal_status === 'accepted' ? '#dcfce7' : ev.appeal_status === 'rejected' ? '#fee2e2' : '#fef3c7',
                              color: ev.appeal_status === 'accepted' ? '#15803d' : ev.appeal_status === 'rejected' ? '#b91c1c' : '#b45309'
                            }}
                          >
                            {ev.appeal_status === 'accepted' ? '✓ Kháng nghị được duyệt' : ev.appeal_status === 'rejected' ? '✗ Kháng nghị bị bác' : '⏳ Chờ Admin duyệt'}
                          </span>
                        ) : ev.canAppeal ? (
                          <button
                            className="miniBtn"
                            onClick={() => handleOpenAppealModal(ev)}
                            style={{ background: '#f8fafc', border: '1px solid #cbd5e1', color: '#0f766e', fontWeight: 600 }}
                          >
                            Kháng nghị (7 ngày)
                          </button>
                        ) : ev.reversed_of ? (
                          <span style={{ fontSize: 11, color: '#64748b' }}>Đã gỡ phạt</span>
                        ) : (
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal Kháng Nghị */}
      {selectedEventForAppeal && (
        <div className="overlay" onClick={() => setSelectedEventForAppeal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modalHead">
              <div>
                <h2>Gửi kháng nghị trừ điểm uy tín</h2>
                <p>Kháng nghị dòng biến động: {selectedEventForAppeal.rule_name || selectedEventForAppeal.rule_code} ({selectedEventForAppeal.delta} điểm)</p>
              </div>
              <button className="iconBtn" onClick={() => setSelectedEventForAppeal(null)}>✕</button>
            </div>

            <form onSubmit={handleSubmitAppeal} style={{ marginTop: 16 }}>
              <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, fontSize: 13, marginBottom: 16, border: '1px solid #e2e8f0' }}>
                <div><b>Lý do bị trừ:</b> {selectedEventForAppeal.reason || 'Vi phạm'}</div>
                <div><b>Mức trừ:</b> <span style={{ color: '#b91c1c', fontWeight: 700 }}>{selectedEventForAppeal.delta} điểm</span></div>
                <div style={{ color: '#64748b', fontSize: 12, marginTop: 4 }}>
                  Thời hạn: Trong vòng 7 ngày kể từ lúc xảy ra sự kiện. Ban quản trị sẽ đối chiếu và giải quyết trong 3 ngày làm việc.
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Lý do và bằng chứng kháng nghị của bạn <span style={{ color: '#e11d48' }}>*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={appealReason}
                  onChange={(e) => setAppealReason(e.target.value)}
                  placeholder="Trình bày chi tiết lý do bạn cho rằng mức trừ điểm này chưa thỏa đáng hoặc bạn có bằng chứng chuyển khoản, thỏa thuận khác..."
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14 }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="outlineBtn" onClick={() => setSelectedEventForAppeal(null)}>
                  Hủy
                </button>
                <button type="submit" className="primaryBtn" disabled={appealSubmitting || !appealReason.trim()}>
                  {appealSubmitting ? 'Đang gửi...' : 'Gửi kháng nghị'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox xem trước ảnh lớn */}
      {previewImage && (
        <div
          className="overlay"
          style={{ zIndex: 9999, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={() => setPreviewImage(null)}
        >
          <div style={{ maxWidth: '90vw', maxHeight: '90vh', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
            <img
              src={previewImage}
              alt="Xem ảnh lớn"
              style={{ maxWidth: '100%', maxHeight: '85vh', borderRadius: 8, display: 'block', margin: '0 auto', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}
            />
            <button
              onClick={() => setPreviewImage(null)}
              style={{
                position: 'absolute',
                top: -12,
                right: -12,
                background: '#fff',
                color: '#000',
                borderRadius: '50%',
                width: 32,
                height: 32,
                border: 'none',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: 16
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Modal cập nhật hồ sơ */}
      {showProfileModal && (
        <ProfileModal
          user={user}
          close={() => setShowProfileModal(false)}
          notify={notify}
          onSaved={(updated) => {
            setUser(updated);
            setShowProfileModal(false);
          }}
        />
      )}
    </div>
  );
}
