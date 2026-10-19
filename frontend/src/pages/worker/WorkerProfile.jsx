import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import Icon from '../../components/Icon';
import { ProfileModal } from '../../components/FormModals';

export default function WorkerProfile() {
  const { user, setUser, notify, loadMe } = useAuth();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  const profileFields = [
    user?.full_name,
    user?.phone,
    user?.age,
    user?.skills,
    user?.experience,
    user?.availability,
    user?.address,
    user?.avatar_url,
    user?.id_card_front,
    user?.id_card_back
  ];
  const filledCount = profileFields.filter(Boolean).length;
  const profilePercent = Math.round((filledCount / profileFields.length) * 100);

  const requestVerification = async () => {
    setVerificationBusy(true);
    try {
      const d = await api('/verification/request', { method: 'POST' });
      await loadMe();
      notify(d.message || 'Yêu cầu xác thực CCCD đã được gửi tới Quản trị viên.');
    } catch (e) {
      notify(e.message || 'Không thể gửi yêu cầu xác thực.');
    } finally {
      setVerificationBusy(false);
    }
  };

  const isVerified = user?.verification_status === 'approved' || user?.is_verified;
  const isPending = user?.verification_status === 'pending';

  return (
    <div className="container page" style={{ paddingTop: 20 }}>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small">HỒ SƠ CÁ NHÂN & ĐỊNH DANH</div>
          <h1>Hồ sơ người lao động</h1>
          <p>Hồ sơ đầy đủ và đã xác thực CCCD giúp tăng 90% khả năng được nhận việc.</p>
        </div>
      </div>

      <div className="dashboardGrid" style={{ marginTop: 24 }}>
        {/* Cột trái: Chi tiết thông tin */}
        <section className="panel">
          <div className="panelHead">
            <div>
              <h2>Thông tin định danh</h2>
              <p>Thông tin cơ bản dùng để liên lạc và nhận lương.</p>
            </div>
            <button className="primaryBtn" onClick={() => setShowProfileModal(true)}>
              Chỉnh sửa hồ sơ
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Họ và tên</span>
              <b style={{ fontSize: 15 }}>{user?.full_name || 'Chưa cập nhật'}</b>
            </div>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Số điện thoại</span>
              <b style={{ fontSize: 15 }}>{user?.phone || 'Chưa cập nhật'}</b>
            </div>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Địa chỉ Email</span>
              <b style={{ fontSize: 15 }}>{user?.email || 'Chưa cập nhật'}</b>
            </div>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Độ tuổi</span>
              <b style={{ fontSize: 15 }}>{user?.age ? `${user.age} tuổi` : 'Chưa cập nhật'}</b>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Khu vực sinh sống</span>
              <b style={{ fontSize: 15 }}>{user?.address || 'Chưa cập nhật'}</b>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Kỹ năng sở trường</span>
              <div style={{ marginTop: 4 }}>
                {user?.skills ? (
                  <span className="tag" style={{ fontSize: 13, padding: '6px 12px' }}>{user.skills}</span>
                ) : (
                  <span style={{ color: 'var(--muted)', fontSize: 14 }}>Chưa cập nhật</span>
                )}
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Kinh nghiệm làm việc</span>
              <p style={{ marginTop: 4, fontSize: 14, color: '#334155' }}>
                {user?.experience || 'Chưa có thông tin kinh nghiệm làm việc.'}
              </p>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Thời gian sẵn sàng làm việc</span>
              <b style={{ fontSize: 14 }}>{user?.availability || 'Linh hoạt mọi ca'}</b>
            </div>
          </div>

          {/* Phần ảnh hồ sơ đã nộp: Ảnh áo có cổ & CCCD 2 mặt */}
          <div style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid var(--line)' }}>
            <h3 style={{ fontSize: 16, marginBottom: 6 }}>📸 Hồ sơ hình ảnh & Giấy tờ định danh</h3>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 14 }}>
              Ảnh chân dung áo có cổ dùng làm ảnh đại diện hồ sơ; CCCD chỉ dùng để Quản trị viên xét duyệt cấp huy hiệu uy tín.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
              {/* 1. Ảnh chân dung áo có cổ */}
              <div className="uploadCard">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: '#0f766e' }}>
                  👔 Ảnh đại diện (Áo có cổ)
                </div>
                {user?.avatar_url ? (
                  <div className="uploadPreviewBox" onClick={() => setPreviewImage(user.avatar_url)} style={{ cursor: 'pointer' }}>
                    <img src={user.avatar_url} alt="Ảnh chân dung áo có cổ" style={{ objectFit: 'cover' }} />
                  </div>
                ) : (
                  <div style={{ padding: '24px 0', color: 'var(--muted)', fontSize: 13 }}>
                    Chưa có ảnh chân dung
                  </div>
                )}
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, textAlign: 'center' }}>
                  Ảnh nộp khi đăng ký
                </div>
              </div>

              {/* 2. CCCD Mặt trước */}
              <div className="uploadCard">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>🪪 CCCD Mặt trước</div>
                {user?.id_card_front ? (
                  <div className="uploadPreviewBox" onClick={() => setPreviewImage(user.id_card_front)} style={{ cursor: 'pointer' }}>
                    <img src={user.id_card_front} alt="Mặt trước CCCD" />
                  </div>
                ) : (
                  <div style={{ padding: '24px 0', color: 'var(--muted)', fontSize: 13 }}>
                    Chưa có ảnh mặt trước
                  </div>
                )}
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, textAlign: 'center' }}>
                  Đối chiếu danh tính
                </div>
              </div>

              {/* 3. CCCD Mặt sau */}
              <div className="uploadCard">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>🪪 CCCD Mặt sau</div>
                {user?.id_card_back ? (
                  <div className="uploadPreviewBox" onClick={() => setPreviewImage(user.id_card_back)} style={{ cursor: 'pointer' }}>
                    <img src={user.id_card_back} alt="Mặt sau CCCD" />
                  </div>
                ) : (
                  <div style={{ padding: '24px 0', color: 'var(--muted)', fontSize: 13 }}>
                    Chưa có ảnh mặt sau
                  </div>
                )}
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, textAlign: 'center' }}>
                  Đối chiếu danh tính
                </div>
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
            <span
              title="Ảnh đại diện áo có cổ nộp khi đăng ký"
              style={{
                position: 'absolute',
                bottom: 0,
                right: 0,
                background: '#0f766e',
                color: '#fff',
                fontSize: 14,
                width: 28,
                height: 28,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px solid #ffffff',
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
              }}
            >
              👔
            </span>
          </div>

          <h3 style={{ fontSize: 18 }}>{user?.full_name || 'Người lao động'}</h3>
          <div style={{ fontSize: 13, color: 'var(--muted)', margin: '4px 0 10px' }}>
            {user?.phone && `SĐT: ${user.phone}`} {user?.age && `· ${user.age} tuổi`}
          </div>

          <div className="collarNotice" style={{ marginBottom: 14, fontSize: 11 }}>
            👕 Ảnh đại diện: Chân dung áo có cổ (Nộp khi đăng ký)
          </div>

          <div className="profileProgress">
            <span style={{ width: `${profilePercent}%` }}></span>
          </div>
          <b style={{ fontSize: 13, color: '#334155' }}>Mức độ hoàn thiện: {profilePercent}%</b>

          <div
            style={{
              marginTop: 20,
              padding: '14px',
              borderRadius: 12,
              background: isVerified ? '#ecfdf5' : isPending ? '#fffbeb' : '#f8fafc',
              border: `1px solid ${isVerified ? '#a7f3d0' : isPending ? '#fde68a' : '#e2e8f0'}`,
              textAlign: 'left'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>
              <Icon name="shield" size={18} />
              <span>
                {isVerified
                  ? 'Đã xác thực CCCD'
                  : isPending
                  ? 'Đang chờ Admin duyệt CCCD'
                  : 'Chưa xác thực CCCD'}
              </span>
            </div>
            <p style={{ fontSize: 12, color: 'var(--muted)', margin: '6px 0 0' }}>
              {isVerified
                ? 'Hồ sơ của bạn đã được duyệt và cấp huy hiệu uy tín.'
                : isPending
                ? 'Quản trị viên đang kiểm tra thông tin đối chiếu với CCCD của bạn.'
                : 'Vui lòng tải ảnh CCCD 2 mặt và gửi yêu cầu xác thực để nhận huy hiệu tin cậy.'}
            </p>
          </div>

          {!isVerified && (
            <button
              className="primaryBtn full"
              disabled={verificationBusy || isPending}
              onClick={requestVerification}
              style={{ marginTop: 14 }}
            >
              {verificationBusy
                ? 'Đang gửi yêu cầu...'
                : isPending
                ? 'Đang chờ duyệt'
                : 'Gửi yêu cầu xác thực CCCD'}
            </button>
          )}

          <button
            className="outlineBtn full"
            onClick={() => setShowProfileModal(true)}
            style={{ marginTop: 10 }}
          >
            Chỉnh sửa thông tin
          </button>
        </aside>
      </div>

      {/* Modal phóng to ảnh */}
      {previewImage && (
        <div className="overlay" onClick={() => setPreviewImage(null)}>
          <div style={{ maxWidth: '90vw', maxHeight: '90vh' }}>
            <img src={previewImage} alt="Phóng to" style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
          </div>
        </div>
      )}

      {/* Modal cập nhật profile */}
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
