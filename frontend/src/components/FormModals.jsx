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
  const avatarRef = React.useRef(null);
  const businessPhotoRef = React.useRef(null);
  const frontRef = React.useRef(null);
  const backRef = React.useRef(null);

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

  const submit = async () => {
    if (form.phone && (form.phone.length !== 10 || !form.phone.startsWith('0'))) {
      setErr('Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      await api('/me/profile', { method: 'PUT', body: JSON.stringify(form) });
      const latest = await api('/me');
      onSaved?.(latest.user);
      notify('Đã lưu thông tin hồ sơ thành công.');
      close();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal authModal profileEditModal" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
        <button className="closeBtn" onClick={close} type="button"><Icon name="close" /></button>
        <h2>Cập nhật thông tin hồ sơ</h2>
        <p>Email tài khoản: <strong>{user?.email}</strong></p>

        {/* 1. Ảnh đại diện là ảnh chân dung áo có cổ */}
        <label>Ảnh đại diện: Chân dung áo có cổ (Bắt buộc)</label>
        <div className="avatarUploadWrap">
          {form.avatarUrl ? (
            <img src={form.avatarUrl} alt="Avatar" className="avatarThumb" style={{ objectFit: 'cover' }} />
          ) : (
            <div className="avatarThumb">👔</div>
          )}
          <div style={{ flex: 1 }}>
            <div className="collarNotice">
              👕 Ảnh chụp rõ mặt, áo có cổ lịch sự dùng làm ảnh đại diện hồ sơ và đối chiếu CCCD.
            </div>
            <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="outlineBtn"
                style={{ fontSize: 12, padding: '5px 10px' }}
                onClick={() => avatarRef.current?.click()}
              >
                {form.avatarUrl ? 'Đổi ảnh khác' : 'Tải ảnh từ máy'}
              </button>
              {form.avatarUrl && (
                <button
                  type="button"
                  className="textBtn"
                  style={{ fontSize: 12, color: '#ef4444' }}
                  onClick={() => update('avatarUrl', '')}
                >
                  Xóa ảnh
                </button>
              )}
            </div>
          </div>
          <input
            type="file"
            ref={avatarRef}
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => handleFile(e, 'avatarUrl')}
          />
        </div>

        <label>Họ và tên</label>
        <input
          value={form.fullName}
          onChange={(e) => update('fullName', e.target.value)}
          maxLength={120}
        />

        {/* 2. Số điện thoại & Độ tuổi */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
          <div>
            <label>
              Số điện thoại <small style={{ color: form.phone.length === 10 ? '#0f766e' : '#b42318' }}>({form.phone.length}/10 số)</small>
            </label>
            <input
              value={form.phone}
              onChange={(e) => update('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="0912345678"
              type="tel"
            />
          </div>
          <div>
            <label>Độ tuổi</label>
            <input
              value={form.age}
              onChange={(e) => update('age', e.target.value)}
              type="number"
              min="16"
              max="80"
            />
          </div>
        </div>

        {/* 3. Tải CCCD 2 mặt */}
        <label style={{ marginTop: 10, display: 'block' }}>
          Căn cước công dân (CCCD 2 mặt)
        </label>
        <div className="cccdGrid">
          <div
            className={`uploadCard ${form.idCardFront ? 'hasImage' : ''}`}
            onClick={() => frontRef.current?.click()}
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
              🪪 CCCD Mặt trước
            </div>
            {form.idCardFront ? (
              <div className="uploadPreviewBox">
                <img src={form.idCardFront} alt="CCCD Mặt trước" />
              </div>
            ) : (
              <div style={{ padding: '20px 0', color: '#64748b', fontSize: 11 }}>
                Nhấp để tải mặt trước
              </div>
            )}
            <input
              type="file"
              ref={frontRef}
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => handleFile(e, 'idCardFront')}
            />
          </div>

          <div
            className={`uploadCard ${form.idCardBack ? 'hasImage' : ''}`}
            onClick={() => backRef.current?.click()}
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>
              🪪 CCCD Mặt sau
            </div>
            {form.idCardBack ? (
              <div className="uploadPreviewBox">
                <img src={form.idCardBack} alt="CCCD Mặt sau" />
              </div>
            ) : (
              <div style={{ padding: '20px 0', color: '#64748b', fontSize: 11 }}>
                Nhấp để tải mặt sau
              </div>
            )}
            <input
              type="file"
              ref={backRef}
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => handleFile(e, 'idCardBack')}
            />
          </div>
        </div>

        <label style={{ marginTop: 10, display: 'block' }}>Địa chỉ</label>
        <input
          value={form.address}
          onChange={(e) => update('address', e.target.value)}
          maxLength={300}
        />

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

export function PostModal({ close, notify, onCreated, categories = [], locations = [] }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    title: '',
    jobType: categories[0]?.name || 'Nhà hàng',
    location: '',
    phone: user?.phone || '',
    latitude: null,
    longitude: null,
    mapUrl: '',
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
    const computedShift = `${startTime} – ${endTime}`;
    if (!form.title || !form.location || !startTime || !endTime || !form.pay || !form.description) {
      notify('Vui lòng điền đầy đủ các thông tin bắt buộc.');
      return;
    }

    const cleanPhone = String(form.phone || '').replace(/\s+/g, '');
    if (!cleanPhone || !/^0\d{9}$/.test(cleanPhone)) {
      notify('Vui lòng nhập số điện thoại liên hệ hợp lệ (10 chữ số bắt đầu bằng số 0).');
      return;
    }

    setBusy(true);
    try {
      await api('/jobs', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          phone: cleanPhone,
          shift: computedShift,
          pay: Number(form.pay),
          slots: Number(form.slots),
          latitude: form.latitude,
          longitude: form.longitude,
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

          {/* Ô NHẬP ĐỊA CHỈ & BẢN ĐỒ GOOGLE MAPS TRỰC TIẾP */}
          <div className="wide" style={{ margin: '8px 0 12px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span>📍 Địa điểm làm việc & Bản đồ Google Maps</span>
              <span style={{ fontSize: 11, color: '#0f766e', fontWeight: 500 }}>Gợi ý địa chỉ & xem Google Maps trực tiếp</span>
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

