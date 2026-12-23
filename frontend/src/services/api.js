const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export async function api(path, options = {}) {
  const token = localStorage.getItem('viecgan_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(API_BASE + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || 'Đã có lỗi xảy ra trong quá trình xử lý yêu cầu.');
  }

  return data;
}

export const formatMoney = (n) => new Intl.NumberFormat('vi-VN').format(n) + 'đ';
export const formatDistance = (n) => Number(n) > 0 ? `${Number(n)} km` : 'Gần bạn';

/**
 * Định dạng ngày đi làm ngắn gọn (hiển thị trên Card, Row danh sách việc):
 * Ví dụ: "Hôm nay (20/10)", "Ngày mai (21/10)", "Thứ Ba, 20/10/2026"
 */
export const formatWorkDate = (startAt, shiftText = '') => {
  if (startAt) {
    const d = new Date(startAt);
    if (!isNaN(d.getTime())) {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));

      const dayNames = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
      const dayName = dayNames[d.getDay()];
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');

      if (diffDays === 0) {
        return `Hôm nay (${day}/${month})`;
      } else if (diffDays === 1) {
        return `Ngày mai (${day}/${month})`;
      } else if (diffDays === -1) {
        return `Hôm qua (${day}/${month})`;
      } else {
        return `${dayName}, ${day}/${month}`;
      }
    }
  }

  const match = String(shiftText).match(/\((\d{1,2})[-/](\d{1,2})\)/);
  if (match) {
    const day = String(match[1]).padStart(2, '0');
    const month = String(match[2]).padStart(2, '0');
    return `Ngày ${day}/${month}`;
  }

  const now = new Date();
  return `Hôm nay (${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')})`;
};

/**
 * Định dạng ngày đi làm đầy đủ (hiển thị chi tiết trong Modal xem việc):
 * Ví dụ: "Hôm nay · Thứ Ba, ngày 20/10/2026"
 */
export const formatFullWorkDate = (startAt, shiftText = '') => {
  if (startAt) {
    const d = new Date(startAt);
    if (!isNaN(d.getTime())) {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));

      const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
      const dayName = dayNames[d.getDay()];
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();

      let prefix = '';
      if (diffDays === 0) prefix = 'Hôm nay · ';
      else if (diffDays === 1) prefix = 'Ngày mai · ';
      else if (diffDays === -1) prefix = 'Hôm qua · ';

      return `${prefix}${dayName}, ngày ${day}/${month}/${year}`;
    }
  }

  const match = String(shiftText).match(/\((\d{1,2})[-/](\d{1,2})\)/);
  if (match) {
    const day = String(match[1]).padStart(2, '0');
    const month = String(match[2]).padStart(2, '0');
    return `Ngày ${day}/${month}/${new Date().getFullYear()}`;
  }

  const now = new Date();
  const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  return `Hôm nay · ${dayNames[now.getDay()]}, ngày ${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
};

export const buildGoogleMapsUrl = (lat, lng, address = '') => {
  if (address && String(address).trim()) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(address).trim())}`;
  }
  if (!lat || !lng) return '';
  return `https://www.google.com/maps/search/?api=1&query=${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;
};

export const buildDirectionsUrl = (destLat, destLng, originLat = null, originLng = null, destAddress = '') => {
  const destQuery = destAddress && String(destAddress).trim()
    ? encodeURIComponent(String(destAddress).trim())
    : (destLat && destLng ? `${Number(destLat).toFixed(6)},${Number(destLng).toFixed(6)}` : '');
  if (!destQuery) return '';
  if (originLat && originLng) {
    return `https://www.google.com/maps/dir/?api=1&origin=${Number(originLat).toFixed(6)},${Number(originLng).toFixed(6)}&destination=${destQuery}&travelmode=driving`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${destQuery}&travelmode=driving`;
};

export const toJob = (j) => ({
  ...j,
  id: j.id,
  title: j.title,
  company: j.company || 'Nhà tuyển dụng',
  phone: j.phone || '',
  location: j.location,
  distance: Number(j.distance_km || 0),
  pay: Number(j.pay || 0),
  shift: j.shift,
  type: j.job_type,
  rating: Number(j.employer_rating || 5.0),
  urgent: Boolean(j.urgent),
  verified: Boolean(j.employer_verified),
  desc: j.description,
  status: j.status,
  slots: Number(j.slots || 1),
  acceptedCount: Number(j.accepted_count || 0),
  businessPhoto: j.business_photo || j.avatar_url || '',
  employerAvatar: j.employer_avatar || j.avatar_url || j.business_photo || '',
  latitude: j.latitude ? Number(j.latitude) : null,
  longitude: j.longitude ? Number(j.longitude) : null,
  mapUrl: j.map_url || (j.latitude && j.longitude ? buildGoogleMapsUrl(j.latitude, j.longitude) : ''),
  shiftStartAt: j.shift_start_at,
  shiftEndAt: j.shift_end_at,
  employerReputationScore: j.employer_reputation_score !== null && j.employer_reputation_score !== undefined ? Number(j.employer_reputation_score) : null,
  employerReputationLevel: j.employer_reputation_level,
  employerOnTimePayRate: j.employer_on_time_pay_rate !== null && j.employer_on_time_pay_rate !== undefined ? Number(j.employer_on_time_pay_rate) : null,
  hasApplied: Boolean(j.has_applied)
});
