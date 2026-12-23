import React, { useState, useEffect } from 'react';
import { Icon } from './Icon.jsx';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export function NotificationsModal({ close, notify, onRefreshUnread }) {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setBusy(true);
    setError('');
    try {
      const d = await api('/me/notifications');
      setItems(d.notifications || []);
      onRefreshUnread?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (item) => {
    try {
      await api(`/notifications/${item.id}/read`, { method: 'PATCH' });
      setItems((old) => old.map((n) => n.id === item.id ? { ...n, is_read: true } : n));
      onRefreshUnread?.();
    } catch (e) {
      notify(e.message);
    }
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal authModal notificationModal">
        <button className="closeBtn" onClick={close}><Icon name="close" /></button>
        <h2>Hộp thông báo</h2>
        <p>Cập nhật trạng thái duyệt đơn, ca làm và tin nhắn hệ thống.</p>

        {busy ? (
          <div className="emptyState">Đang tải thông báo...</div>
        ) : error ? (
          <div className="adminNotice">
            <p>{error}</p>
            <button className="outlineBtn" onClick={load}>Thử lại</button>
          </div>
        ) : items.length === 0 ? (
          <div className="emptyState">Bạn chưa có thông báo nào.</div>
        ) : (
          items.map((n) => (
            <div key={n.id} className={`notificationItem ${n.is_read ? 'read' : ''}`}>
              <div>
                <b>{n.title}</b>
                <p>{n.body}</p>
                <small>{new Date(n.created_at).toLocaleString('vi-VN')}</small>
              </div>
              {!n.is_read && (
                <button className="miniBtn" onClick={() => markRead(n)}>
                  Đã đọc
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function ProfileModal({ user, close, notify, onSaved }) {
  const [form, setForm] = useState({
    fullName: user?.full_name || '',
    phone: user?.phone || '',
    age: user?.age || 20,
    avatarUrl: user?.avatar_url || '',
    businessPhoto: user?.employer_business_photo || user?.business_photo || '',
    idCardFront: user?.id_card_front || '',
    idCardBack: user?.id_card_back || '',
    skills: user?.skills || '',
    experience: user?.experience || '',
    availability: user?.availability || '',
    address: user?.role === 'employer' ? (user?.business_address || user?.address || '') : (user?.address || ''),
    businessName: user?.business_name || '',
    description: user?.description || ''
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const businessPhotoRef = React.useRef(null);

  // State đổi mật khẩu
  const [passForm, setPassForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPass, setShowPass] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const [passBusy, setPassBusy] = useState(false);
  const [passMsg, setPassMsg] = useState({ type: '', text: '' });

  const update = (k, v) => setForm((x) => ({ ...x, [k]: v }));

  const handleFile = (e, key) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErr('Dung lượng ảnh tối đa 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      update(key, reader.result);
      setErr('');
    };
    reader.readAsDataURL(file);
  };

  const handleChangePassword = async (e) => {
    e?.preventDefault?.();
    setPassMsg({ type: '', text: '' });

    if (!passForm.currentPassword) {
      setPassMsg({ type: 'error', text: 'Vui lòng nhập mật khẩu hiện tại.' });
      return;
    }
    if (!passForm.newPassword) {
      setPassMsg({ type: 'error', text: 'Vui lòng nhập mật khẩu mới.' });
      return;
    }
    if (passForm.newPassword.length < 6) {
      setPassMsg({ type: 'error', text: 'Mật khẩu mới phải có tối thiểu 6 ký tự.' });
      return;
    }
    if (passForm.newPassword !== passForm.confirmPassword) {
      setPassMsg({ type: 'error', text: 'Xác nhận mật khẩu mới không khớp.' });
      return;
    }
    if (passForm.currentPassword === passForm.newPassword) {
      setPassMsg({ type: 'error', text: 'Mật khẩu mới không được trùng với mật khẩu hiện tại.' });
      return;
    }

    try {
      setPassBusy(true);
      const res = await api('/me/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: passForm.currentPassword,
          newPassword: passForm.newPassword,
          confirmPassword: passForm.confirmPassword
        })
      });
      setPassMsg({ type: 'success', text: res.message || 'Đổi mật khẩu tài khoản thành công!' });
      notify?.(res.message || 'Đổi mật khẩu tài khoản thành công!');
      setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPassMsg({ type: 'error', text: err.message || 'Không thể đổi mật khẩu.' });
    } finally {
      setPassBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setErr('');
    try {
      // 1. Cập nhật thông tin hồ sơ
      await api('/me/profile', { method: 'PUT', body: JSON.stringify(form) });
      const latest = await api('/me');
      onSaved?.(latest.user);

      // 2. Nếu người dùng có nhập form đổi mật khẩu thì thực hiện đổi luôn
      if (passForm.currentPassword || passForm.newPassword || passForm.confirmPassword) {
        if (!passForm.currentPassword || !passForm.newPassword) {
          throw new Error('Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.');
        }
        if (passForm.newPassword.length < 6) {
          throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự.');
        }
        if (passForm.newPassword !== passForm.confirmPassword) {
          throw new Error('Xác nhận mật khẩu mới không khớp.');
        }
        await api('/me/password', {
          method: 'PUT',
          body: JSON.stringify({
            currentPassword: passForm.currentPassword,
            newPassword: passForm.newPassword,
            confirmPassword: passForm.confirmPassword
          })
        });
        notify('Đã lưu thông tin hồ sơ và đổi mật khẩu thành công.');
      } else {
        notify('Đã lưu thông tin hồ sơ thành công.');
      }

      close();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal authModal profileEditModal" style={{ maxWidth: 560, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        <button className="closeBtn" onClick={close} type="button"><Icon name="close" /></button>
        <h2>{user?.role === 'employer' ? 'Chỉnh sửa thông tin cơ sở' : 'Chỉnh sửa thông tin cá nhân'}</h2>
        <p>Email tài khoản: <strong>{user?.email}</strong> · Vai trò: <b>{user?.role === 'worker' ? 'Người lao động' : 'Nhà tuyển dụng'}</b></p>

        {/* THÔNG BÁO KHÓA THÔNG TIN ĐỊNH DANH CCCD */}
        <div style={{
          background: '#f8fafc',
          border: '1px solid #cbd5e1',
          borderRadius: 12,
          padding: '12px 16px',
          margin: '12px 0 18px',
          fontSize: 13,
          color: '#334155',
          lineHeight: 1.5,
          display: 'flex',
          gap: 12,
          alignItems: 'flex-start'
        }}>
          <span style={{ fontSize: 20 }}>🔒</span>
          <div>
            <strong style={{ color: '#0f172a' }}>Thông tin định danh CCCD đã được cố định:</strong>
            <div style={{ marginTop: 2, color: '#475569', fontSize: 12 }}>
              Ảnh đại diện (áo có cổ), ảnh 2 mặt CCCD, họ tên, số điện thoại, độ tuổi và địa chỉ được giữ nguyên theo hồ sơ đăng ký để Ban quản trị đối soát, phê duyệt và đảm bảo uy tín. Nếu cần đính chính thông tin pháp lý, vui lòng liên hệ Admin để được hỗ trợ.
            </div>
          </div>
        </div>

        {/* 1. KHỐI THÔNG TIN ĐỊNH DANH CỐ ĐỊNH (READ-ONLY) */}
        <div style={{ background: '#f1f5f9', padding: '14px 16px', borderRadius: 12, marginBottom: 18, border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>🔒</span> Thông tin định danh đã xác thực (Không thể thay đổi)
          </div>

          {/* 1. Ảnh đại diện là ảnh chân dung áo có cổ */}
          <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
            Ảnh đại diện: Chân dung áo có cổ (Cố định theo đăng ký)
          </label>
          <div className="avatarUploadWrap" style={{ background: '#ffffff', padding: '10px 14px', borderRadius: 10, border: '1px solid #cbd5e1', marginTop: 4 }}>
            {form.avatarUrl ? (
              <img src={form.avatarUrl} alt="Avatar" className="avatarThumb" style={{ objectFit: 'cover' }} />
            ) : (
              <div className="avatarThumb">👔</div>
            )}
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, color: '#0f766e', fontWeight: 600 }}>
                🔒 Ảnh chụp rõ mặt, áo có cổ lịch sự đã đăng ký
              </div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                Dùng đối chiếu Căn cước công dân và hiển thị làm ảnh nhận diện trên hệ thống.
              </div>
            </div>
          </div>

          {/* Họ tên & Địa chỉ */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10, marginTop: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>Họ và tên 🔒</label>
              <input
                value={form.fullName}
                readOnly
                disabled
                style={{ background: '#e2e8f0', color: '#334155', cursor: 'not-allowed', fontWeight: 600 }}
              />
            </div>
          </div>

          {/* Số điện thoại & Độ tuổi */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10, marginTop: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                Số điện thoại 🔒
              </label>
              <input
                value={form.phone}
                readOnly
                disabled
                style={{ background: '#e2e8f0', color: '#334155', cursor: 'not-allowed', fontWeight: 600 }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>Độ tuổi 🔒</label>
              <input
                value={form.age ? `${form.age} tuổi` : ''}
                readOnly
                disabled
                style={{ background: '#e2e8f0', color: '#334155', cursor: 'not-allowed', fontWeight: 600 }}
              />
            </div>
          </div>

          {/* Địa chỉ */}
          <div style={{ marginTop: 10 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>Địa chỉ thường trú / Trụ sở 🔒</label>
            <input
              value={form.address || 'Chưa cập nhật'}
              readOnly
              disabled
              style={{ background: '#e2e8f0', color: '#334155', cursor: 'not-allowed', fontWeight: 600 }}
            />
          </div>

          {/* CCCD 2 mặt (Cố định, không cho chọn lại) */}
          <label style={{ marginTop: 12, display: 'block', fontSize: 12, fontWeight: 600, color: '#475569' }}>
            Ảnh Căn cước công dân (CCCD 2 mặt) 🔒
          </label>
          <div className="cccdGrid" style={{ marginTop: 4 }}>
            <div className={`uploadCard ${form.idCardFront ? 'hasImage' : ''}`} style={{ cursor: 'default' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
                🪪 CCCD Mặt trước
              </div>
              {form.idCardFront ? (
                <div className="uploadPreviewBox">
                  <img src={form.idCardFront} alt="CCCD Mặt trước" />
                </div>
              ) : (
                <div style={{ padding: '20px 0', color: '#64748b', fontSize: 11 }}>
                  Chưa có ảnh mặt trước
                </div>
              )}
            </div>

            <div className={`uploadCard ${form.idCardBack ? 'hasImage' : ''}`} style={{ cursor: 'default' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
                🪪 CCCD Mặt sau
              </div>
              {form.idCardBack ? (
                <div className="uploadPreviewBox">
                  <img src={form.idCardBack} alt="CCCD Mặt sau" />
                </div>
              ) : (
                <div style={{ padding: '20px 0', color: '#64748b', fontSize: 11 }}>
                  Chưa có ảnh mặt sau
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2. KHỐI THÔNG TIN CHO PHÉP ĐIỀU CHỈNH */}
        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f766e', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>✏️</span> Thông tin có thể cập nhật
        </div>

        {user?.role === 'worker' ? (
          <>
            <label>Kỹ năng làm việc</label>
            <textarea
              rows="2"
              value={form.skills}
              onChange={(e) => update('skills', e.target.value)}
              placeholder="VD: Phục vụ bàn, phụ bếp, thu ngân, giao hàng..."
            />
            <label>Kinh nghiệm làm việc</label>
            <textarea
              rows="3"
              value={form.experience}
              onChange={(e) => update('experience', e.target.value)}
              placeholder="Mô tả các ca hoặc nơi bạn đã từng làm việc..."
            />
            <label>Khung giờ rảnh có thể nhận việc</label>
            <input
              value={form.availability}
              onChange={(e) => update('availability', e.target.value)}
              placeholder="VD: Tối từ 17h, cuối tuần..."
            />
          </>
        ) : (
          <>
            <label>Tên cơ sở / Tên quán</label>
            <input
              value={form.businessName}
              onChange={(e) => update('businessName', e.target.value)}
            />

            {/* Hình ảnh quán / Cơ sở kinh doanh để hiển thị đại diện trên web */}
            <label style={{ marginTop: 10, display: 'block' }}>
              Hình ảnh quán / Cơ sở kinh doanh (Ảnh đại diện trên web)
            </label>
            <div className="avatarUploadWrap" style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 10, border: '1px dashed #cbd5e1' }}>
              {form.businessPhoto ? (
                <img src={form.businessPhoto} alt="Ảnh quán" className="avatarThumb" style={{ width: 72, height: 72, borderRadius: 8, objectFit: 'cover' }} />
              ) : (
                <div className="avatarThumb" style={{ width: 72, height: 72, borderRadius: 8, fontSize: 30, background: '#f1f5f9' }}>🏪</div>
              )}
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: '#475569' }}>
                  Ảnh mặt tiền quán hoặc không gian cửa hàng hiển thị trên website.
                </div>
                <div style={{ marginTop: 6, display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="outlineBtn"
                    style={{ fontSize: 11, padding: '4px 8px' }}
                    onClick={() => businessPhotoRef.current?.click()}
                  >
                    {form.businessPhoto ? 'Đổi ảnh quán' : 'Tải ảnh quán'}
                  </button>
                  {form.businessPhoto && (
                    <button
                      type="button"
                      className="textBtn"
                      style={{ fontSize: 11, color: '#ef4444' }}
                      onClick={() => update('businessPhoto', '')}
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>
              </div>
              <input
                type="file"
                ref={businessPhotoRef}
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => handleFile(e, 'businessPhoto')}
              />
            </div>

            <label style={{ marginTop: 10, display: 'block' }}>Giới thiệu về cơ sở kinh doanh</label>
            <textarea
              rows="3"
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Mô tả ngành nghề, không gian, văn hóa làm việc..."
            />
          </>
        )}

        {/* 3. KHỐI ĐỔI MẬT KHẨU TÀI KHOẢN */}
        <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#0f766e', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>🔐</span> Đổi mật khẩu tài khoản
          </div>
          <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 12px 0', lineHeight: 1.5 }}>
            Nhập mật khẩu hiện tại và mật khẩu mới (tối thiểu 6 ký tự) nếu bạn muốn thay đổi.
          </p>

          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 16px' }}>
            {/* Mật khẩu hiện tại */}
            <div style={{ marginBottom: 10 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#334155', display: 'block', marginBottom: 4 }}>
                Mật khẩu hiện tại
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showPass.current ? 'text' : 'password'}
                  value={passForm.currentPassword}
                  onChange={(e) => setPassForm(p => ({ ...p, currentPassword: e.target.value }))}
                  placeholder="Nhập mật khẩu đang sử dụng"
                  style={{ width: '100%', paddingRight: 38, background: '#ffffff', boxSizing: 'border-box' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => ({ ...p, current: !p.current }))}
                  style={{
                    position: 'absolute',
                    right: 8,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 14,
                    color: '#64748b',
                    padding: 4
                  }}
                  title={showPass.current ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPass.current ? '👁️' : '🙈'}
                </button>
              </div>
            </div>

            {/* Mật khẩu mới & Xác nhận */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 10 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#334155', display: 'block', marginBottom: 4 }}>
                  Mật khẩu mới
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    type={showPass.new ? 'text' : 'password'}
                    value={passForm.newPassword}
                    onChange={(e) => setPassForm(p => ({ ...p, newPassword: e.target.value }))}
                    placeholder="Tối thiểu 6 ký tự"
                    style={{ width: '100%', paddingRight: 38, background: '#ffffff', boxSizing: 'border-box' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => ({ ...p, new: !p.new }))}
                    style={{
                      position: 'absolute',
                      right: 8,
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 14,
                      color: '#64748b',
                      padding: 4
                    }}
                    title={showPass.new ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPass.new ? '👁️' : '🙈'}
                  </button>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#334155', display: 'block', marginBottom: 4 }}>
                  Xác nhận mật khẩu mới
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    type={showPass.confirm ? 'text' : 'password'}
                    value={passForm.confirmPassword}
                    onChange={(e) => setPassForm(p => ({ ...p, confirmPassword: e.target.value }))}
                    placeholder="Nhập lại mật khẩu mới"
                    style={{ width: '100%', paddingRight: 38, background: '#ffffff', boxSizing: 'border-box' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => ({ ...p, confirm: !p.confirm }))}
                    style={{
                      position: 'absolute',
                      right: 8,
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 14,
                      color: '#64748b',
                      padding: 4
                    }}
                    title={showPass.confirm ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPass.confirm ? '👁️' : '🙈'}
                  </button>
                </div>
              </div>
            </div>

            {passMsg.text && (
              <div style={{
                padding: '8px 12px',
                borderRadius: 8,
                fontSize: 12.5,
                margin: '8px 0 10px',
                background: passMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
                color: passMsg.type === 'success' ? '#166534' : '#b91c1c',
                border: `1px solid ${passMsg.type === 'success' ? '#bbf7d0' : '#fecaca'}`
              }}>
                {passMsg.type === 'success' ? '✓ ' : '✕ '} {passMsg.text}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
              <button
                type="button"
                className="miniBtn"
                style={{
                  background: (!passForm.currentPassword || !passForm.newPassword) ? '#cbd5e1' : '#0f766e',
                  color: '#ffffff',
                  padding: '7px 16px',
                  fontSize: 12.5,
                  fontWeight: 600,
                  borderRadius: 8,
                  cursor: (!passForm.currentPassword || !passForm.newPassword) ? 'not-allowed' : 'pointer'
                }}
                disabled={passBusy || !passForm.currentPassword || !passForm.newPassword}
                onClick={handleChangePassword}
              >
                {passBusy ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>
            </div>
          </div>
        </div>

        {err && <div className="formError" style={{ margin: '10px 0' }}>{err}</div>}

        <div className="modalActions">
          <button className="outlineBtn" onClick={close}>Hủy</button>
          <button className="primaryBtn" disabled={busy} onClick={submit}>
            {busy ? 'Đang lưu...' : 'Lưu hồ sơ'}
          </button>
        </div>
      </div>
    </div>
  );
}

import MapLocationPicker from './MapLocationPicker.jsx';
import { isWithinVietnam } from './map/LeafletFix.js';

export function PostModal({ close, notify, onCreated, categories = [], locations = [] }) {
  const { user } = useAuth();
  const todayStr = new Date().toISOString().split('T')[0];
  const [shiftDate, setShiftDate] = useState(todayStr);
  const [form, setForm] = useState({
    title: '',
    jobType: categories[0]?.name || 'Nhà hàng',
    location: user?.business_address || user?.address || '54 Phố Triều Khúc, Phường Thanh Xuân Nam, Quận Thanh Xuân, Hà Nội',
    phone: user?.phone || '',
    latitude: 20.985651,
    longitude: 105.797204,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=20.985651,105.797204',
    slots: 1,
    shift: '',
    pay: '',
    description: '',
    urgent: false
  });
  const [startTime, setStartTime] = useState('17:30');
  const [endTime, setEndTime] = useState('22:30');
  const [busy, setBusy] = useState(false);
  const update = (k, v) => setForm((x) => ({ ...x, [k]: v }));

  const submit = async () => {
    if (!form.title || !form.location || !shiftDate || !startTime || !endTime || !form.pay || !form.description) {
      notify('Vui lòng điền đầy đủ các thông tin bắt buộc.');
      return;
    }

    let lat = form.latitude ? Number(form.latitude) : 20.985651;
    let lng = form.longitude ? Number(form.longitude) : 105.797204;

    if (!isWithinVietnam(lat, lng)) {
      notify('Vị trí làm việc đã chọn nằm ngoài lãnh thổ Việt Nam. Vui lòng chọn địa điểm trong nước.');
      return;
    }

    const cleanPhone = String(form.phone || '').replace(/\s+/g, '');
    if (!cleanPhone || !/^0\d{9}$/.test(cleanPhone)) {
      notify('Vui lòng nhập số điện thoại liên hệ hợp lệ (10 chữ số bắt đầu bằng số 0).');
      return;
    }

    // Tính toán shift_start_at và shift_end_at
    const startIso = `${shiftDate}T${startTime}:00`;
    let endIso = `${shiftDate}T${endTime}:00`;
    if (endTime <= startTime) {
      const nextDay = new Date(new Date(shiftDate).getTime() + 86400000).toISOString().split('T')[0];
      endIso = `${nextDay}T${endTime}:00`;
    }

    const dateFormatted = new Date(shiftDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    const computedShift = `${startTime} – ${endTime} (${dateFormatted})`;

    setBusy(true);
    try {
      await api('/jobs', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          phone: cleanPhone,
          shift: computedShift,
          shiftStartAt: new Date(startIso).toISOString(),
          shiftEndAt: new Date(endIso).toISOString(),
          pay: Number(form.pay),
          slots: Number(form.slots),
          latitude: lat,
          longitude: lng,
          mapUrl: form.mapUrl || (form.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(form.location)}` : '')
        })
      });
      close();
      await onCreated();
      notify('Đăng tin tuyển dụng thành công!');
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };

  const isYeu = user?.reputation_level === 'yeu' || (user?.reputation_score !== undefined && user?.reputation_score < 30);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal postModal" style={{ width: 'min(720px, 100%)', maxHeight: '92vh', overflowY: 'auto' }}>
        <div className="modalHead">
          <div>
            <div className="eyebrow small">ĐĂNG TIN TUYỂN DỤNG</div>
            <h2>Tạo ca làm việc mới</h2>
          </div>
          <button className="closeBtn" onClick={close}><Icon name="close" /></button>
        </div>

        {isYeu && (
          <div style={{
            background: '#fff1f2',
            border: '1px solid #fecdd3',
            borderRadius: 10,
            padding: '10px 14px',
            marginBottom: 16,
            fontSize: 13,
            color: '#9f1239',
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}>
            <span>⚠️</span>
            <div>
              <strong>Lưu ý quy chế uy tín (Mức Yếu):</strong> Tài khoản của bạn có điểm uy tín &lt; 30. Hệ thống giới hạn tối đa <strong>1 tin tuyển dụng mở cùng lúc</strong>.
            </div>
          </div>
        )}

        <div className="formGrid">
          <label className="wide">
            Tên công việc <span style={{ color: '#ef4444' }}>*</span>
            <input
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="VD: Phục vụ bàn ca tối"
            />
          </label>

          <label>
            Số điện thoại liên hệ <span style={{ color: '#ef4444' }}>*</span>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="VD: 0912345678"
              maxLength={10}
            />
          </label>

          <label>
            Loại hình công việc
            <select
              value={form.jobType}
              onChange={(e) => update('jobType', e.target.value)}
            >
              {categories && categories.length > 0 ? (
                categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))
              ) : (
                <>
                  <option>Nhà hàng</option>
                  <option>F&B</option>
                  <option>Kho vận</option>
                  <option>Sự kiện</option>
                  <option>Dịch vụ</option>
                </>
              )}
            </select>
          </label>

          <label>
            Số lượng người cần tuyển
            <input
              type="number"
              min="1"
              value={form.slots}
              onChange={(e) => update('slots', e.target.value)}
            />
          </label>

          {/* Ô NHẬP ĐỊA CHỈ & BẢN ĐỒ OPENSTREETMAP TRỰC TIẾP */}
          <div className="wide" style={{ margin: '8px 0 12px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span>📍 Địa điểm làm việc & Bản đồ vị trí</span>
              <span style={{ fontSize: 11, color: '#0f766e', fontWeight: 500 }}>Gợi ý địa chỉ tiếng Việt & bấm/kéo ghim trên bản đồ</span>
            </label>
            <MapLocationPicker
              value={form.location}
              latitude={form.latitude}
              longitude={form.longitude}
              placeholder="Nhập địa chỉ cơ sở (VD: 54 Triều Khúc, Thanh Xuân)..."
              onChange={(addr, geo) => {
                setForm((prev) => ({
                  ...prev,
                  location: addr,
                  latitude: geo.latitude,
                  longitude: geo.longitude,
                  mapUrl: geo.mapUrl
                }));
              }}
            />
          </div>

          {/* NGÀY LÀM VIỆC CỦA CA */}
          <div className="wide" style={{ margin: '4px 0 10px' }}>
            <label style={{ marginBottom: 6, display: 'block' }}>
              📅 Ngày làm việc <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="date"
                value={shiftDate}
                min={todayStr}
                onChange={(e) => setShiftDate(e.target.value)}
                required
                style={{ padding: '9px 12px', fontSize: 13, minWidth: 180 }}
              />
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span style={{ fontSize: 11, color: '#64748b' }}>Chọn nhanh:</span>
                {[
                  { label: 'Hôm nay', offset: 0 },
                  { label: 'Ngày mai', offset: 1 },
                  { label: 'Ngày kia', offset: 2 }
                ].map((d) => {
                  const targetDate = new Date();
                  targetDate.setDate(targetDate.getDate() + d.offset);
                  const str = targetDate.toISOString().split('T')[0];
                  const isSel = shiftDate === str;
                  return (
                    <button
                      key={d.label}
                      type="button"
                      onClick={() => setShiftDate(str)}
                      style={{
                        fontSize: 11,
                        padding: '4px 10px',
                        background: isSel ? '#0f766e' : '#f1f5f9',
                        color: isSel ? '#ffffff' : '#334155',
                        border: '1px solid #cbd5e1',
                        borderRadius: 12,
                        cursor: 'pointer',
                        fontWeight: isSel ? 600 : 400
                      }}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* KHUNG GIỜ LÀM VIỆC: 2 MỤC CHỌN GIỜ RIÊNG BIỆT (TỪ MẤY GIỜ ĐẾN MẤY GIỜ) */}
          <div className="wide" style={{ margin: '4px 0 10px' }}>
            <label style={{ marginBottom: 6, display: 'block' }}>
              Khung giờ làm việc (Từ mấy giờ đến mấy giờ) <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 12, alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 4 }}>
                  Từ mấy giờ (Bắt đầu):
                </span>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                  style={{ padding: '9px 12px', fontSize: 13, width: '100%' }}
                />
              </div>

              <span style={{ fontSize: 18, color: '#0f766e', fontWeight: 700, marginTop: 18 }}>➔</span>

              <div>
                <span style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 4 }}>
                  Đến mấy giờ (Kết thúc):
                </span>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                  style={{ padding: '9px 12px', fontSize: 13, width: '100%' }}
                />
              </div>
            </div>

            {/* Ca làm mẫu chọn nhanh */}
            <div style={{ display: 'flex', gap: 6, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11, color: '#64748b' }}>Chọn nhanh:</span>
              {[
                { label: 'Ca sáng (08:00 – 12:00)', start: '08:00', end: '12:00' },
                { label: 'Ca chiều (13:00 – 17:00)', start: '13:00', end: '17:00' },
                { label: 'Ca tối (17:30 – 22:30)', start: '17:30', end: '22:30' },
                { label: 'Ca đêm (22:00 – 06:00)', start: '22:00', end: '06:00' }
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setStartTime(preset.start);
                    setEndTime(preset.end);
                  }}
                  style={{
                    fontSize: 11,
                    padding: '3px 8px',
                    background: startTime === preset.start && endTime === preset.end ? '#dcfce7' : '#f1f5f9',
                    color: startTime === preset.start && endTime === preset.end ? '#15803d' : '#334155',
                    border: '1px solid #cbd5e1',
                    borderRadius: 12,
                    cursor: 'pointer'
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <label>
            Mức thu nhập (VND / ca)
            <input
              type="number"
              min="0"
              value={form.pay}
              onChange={(e) => update('pay', e.target.value)}
              placeholder="VD: 200000"
            />
          </label>
          <label className="wide">
            Mô tả nhiệm vụ & yêu cầu
            <textarea
              rows="4"
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="Ghi rõ các đầu việc cần làm, trang phục yêu cầu và hỗ trợ ăn uống (nếu có)..."
            />
          </label>
          <label className="wide checkRow">
            <input
              type="checkbox"
              checked={form.urgent}
              onChange={(e) => update('urgent', e.target.checked)}
            />
            Đánh dấu ca làm CẦN TUYỂN GẤP (ưu tiên hiển thị lên đầu trang)
          </label>
        </div>

        <div className="postNote">
          <Icon name="shield" />
          <span>Ghim chuẩn vị trí trên bản đồ giúp Người lao động ước lượng khoảng cách và ứng tuyển nhanh hơn gấp 2 lần.</span>
        </div>

        <div className="modalActions">
          <button className="outlineBtn" onClick={close}>Hủy</button>
          <button className="primaryBtn large" disabled={busy} onClick={submit}>
            {busy ? 'Đang tạo tin...' : 'Đăng tin ngay'} <Icon name="arrow" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

