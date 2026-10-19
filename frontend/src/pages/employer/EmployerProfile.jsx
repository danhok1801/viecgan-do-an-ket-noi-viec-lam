import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import { ProfileModal } from '../../components/FormModals';

export default function EmployerProfile() {
  const { user, setUser, notify } = useAuth();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  const businessPhoto = user?.employer_business_photo || user?.business_photo;
  const isVerified = user?.verification_status === 'approved' || user?.is_verified;
  const isPending = user?.verification_status === 'pending';

  return (
    <div className="container page" style={{ paddingTop: 20 }}>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small">THÔNG TIN CƠ SỞ TUYỂN DỤNG</div>
          <h1>Hồ sơ nhà tuyển dụng</h1>
          <p>Thông tin cơ sở minh bạch và đã xác thực CCCD giúp người lao động tin tưởng và nộp đơn nhanh hơn.</p>
        </div>
      </div>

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
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Tên cơ sở / Đơn vị</span>
              <b style={{ fontSize: 16, color: '#0f172a' }}>{user?.business_name || user?.company_name || user?.full_name || 'Chưa cập nhật'}</b>
            </div>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Người đại diện pháp lý</span>
              <b style={{ fontSize: 16, color: '#0f172a' }}>{user?.full_name || 'Chưa cập nhật'}</b>
            </div>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Số điện thoại liên hệ</span>
              <b style={{ fontSize: 16, color: '#0f172a' }}>{user?.phone || 'Chưa cập nhật'}</b>
            </div>
            <div>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Địa chỉ Email</span>
              <b style={{ fontSize: 16, color: '#0f172a' }}>{user?.email || 'Chưa cập nhật'}</b>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Địa chỉ trụ sở / Cửa hàng</span>
              <b style={{ fontSize: 15, color: '#0f172a' }}>{user?.business_address || user?.address || 'Hà Nội'}</b>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Mô tả ngắn về cơ sở</span>
              <p style={{ marginTop: 4, fontSize: 14, color: '#334155', lineHeight: 1.6 }}>
                {user?.description || user?.company_description || 'Cơ sở kinh doanh hoạt động tại Hà Nội, cung cấp các ca làm việc ngắn hạn công bằng, thanh toán sòng phẳng.'}
              </p>
            </div>
          </div>

          {/* KHU VỰC HỒ SƠ ẢNH ĐÃ NỘP (ẢNH ÁO CÓ CỔ + ẢNH QUÁN + CCCD 2 MẶT) */}
          <div style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid var(--line)' }}>
            <h3 style={{ fontSize: 16, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>📸 Hồ sơ hình ảnh & Định danh pháp lý</span>
            </h3>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>
              Ảnh chân dung áo có cổ dùng làm ảnh đại diện hồ sơ; Ảnh quán dùng hiển thị đại diện trên website.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              {/* 1. Ảnh đại diện chân dung áo có cổ */}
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
                    Chưa tải ảnh chân dung
                  </div>
                )}
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, textAlign: 'center' }}>
                  Ảnh người đại diện đối chiếu CCCD
                </div>
              </div>

              {/* 2. Hình ảnh quán / cơ sở kinh doanh */}
              <div className="uploadCard">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: '#d97706' }}>
                  🏪 Ảnh quán / Cơ sở trên web
                </div>
                {businessPhoto ? (
                  <div className="uploadPreviewBox" onClick={() => setPreviewImage(businessPhoto)} style={{ cursor: 'pointer' }}>
                    <img src={businessPhoto} alt="Hình ảnh quán" style={{ objectFit: 'cover' }} />
                  </div>
                ) : (
                  <div style={{ padding: '24px 0', color: 'var(--muted)', fontSize: 13 }}>
                    Chưa tải ảnh quán
                  </div>
                )}
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, textAlign: 'center' }}>
                  Ảnh thương hiệu hiển thị trên web
                </div>
              </div>

              {/* 3. CCCD Mặt trước */}
              <div className="uploadCard">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                  🪪 CCCD Mặt trước
                </div>
                {user?.id_card_front ? (
                  <div className="uploadPreviewBox" onClick={() => setPreviewImage(user.id_card_front)} style={{ cursor: 'pointer' }}>
                    <img src={user.id_card_front} alt="Mặt trước CCCD" style={{ objectFit: 'cover' }} />
                  </div>
                ) : (
                  <div style={{ padding: '24px 0', color: 'var(--muted)', fontSize: 13 }}>
                    Chưa có ảnh mặt trước
                  </div>
                )}
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, textAlign: 'center' }}>
                  Định danh pháp lý
                </div>
              </div>

              {/* 4. CCCD Mặt sau */}
              <div className="uploadCard">
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                  🪪 CCCD Mặt sau
                </div>
                {user?.id_card_back ? (
                  <div className="uploadPreviewBox" onClick={() => setPreviewImage(user.id_card_back)} style={{ cursor: 'pointer' }}>
                    <img src={user.id_card_back} alt="Mặt sau CCCD" style={{ objectFit: 'cover' }} />
                  </div>
                ) : (
                  <div style={{ padding: '24px 0', color: 'var(--muted)', fontSize: 13 }}>
                    Chưa có ảnh mặt sau
                  </div>
                )}
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 6, textAlign: 'center' }}>
                  Định danh pháp lý
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cột phải: Thẻ đại diện & Trạng thái duyệt */}
        <aside className="panel profilePanel">
          {/* ẢNH ĐẠI DIỆN LÀ ẢNH ÁO CÓ CỔ NỘP KHI ĐĂNG KÝ */}
          <div style={{ position: 'relative', width: 96, height: 96, margin: '0 auto 12px' }}>
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt="Ảnh đại diện áo có cổ"
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '3px solid #0f766e',
                  boxShadow: '0 4px 14px rgba(15, 118, 110, 0.25)'
                }}
              />
            ) : (
              <div
                className="profileAvatar"
                style={{
                  width: 96,
                  height: 96,
                  fontSize: 38,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#f1f5f9'
                }}
              >
                👔
              </div>
            )}
            <span
              title="Ảnh chân dung áo có cổ nộp khi đăng ký"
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

          <div className="collarNotice" style={{ margin: '6px 0 12px', fontSize: 11 }}>
            👕 Ảnh đại diện: Chân dung áo có cổ (Nộp khi đăng ký)
          </div>

          <h3 style={{ fontSize: 18, color: '#0f172a' }}>{user?.full_name || 'Người đại diện'}</h3>
          <p style={{ fontSize: 13, color: '#0f766e', fontWeight: 600, margin: '2px 0 10px' }}>
            {user?.business_name || user?.company_name || 'Cơ sở kinh doanh'}
          </p>

          <p style={{ fontSize: 13, color: 'var(--muted)', margin: '0 0 14px' }}>
            {user?.phone ? `Hotline: ${user.phone}` : ''}
          </p>

          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: isVerified ? '#ecfdf5' : isPending ? '#fffbeb' : '#f8fafc',
              border: `1px solid ${isVerified ? '#a7f3d0' : isPending ? '#fde68a' : '#e2e8f0'}`,
              textAlign: 'left'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14 }}>
              <Icon name="shield" size={18} />
              <span>
                {isVerified
                  ? 'Đã duyệt hồ sơ & CCCD'
                  : isPending
                  ? 'Đang chờ Admin duyệt hồ sơ'
                  : 'Chưa xác thực hồ sơ'}
              </span>
            </div>
            <p style={{ fontSize: 12, color: 'var(--muted)', margin: '6px 0 0', lineHeight: 1.5 }}>
              {isVerified
                ? 'Hồ sơ người đại diện (ảnh áo có cổ & CCCD) đã được Admin phê duyệt đủ điều kiện đăng tin tuyển dụng.'
                : isPending
                ? 'Admin đang kiểm tra đối chiếu ảnh chân dung áo có cổ với CCCD của bạn trước khi cho phép đăng ca làm việc.'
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
                top: -14,
                right: -14,
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: '#ef4444',
                color: '#fff',
                border: '2px solid #fff',
                fontSize: 16,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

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
