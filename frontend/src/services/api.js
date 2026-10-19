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
  mapUrl: j.map_url || (j.latitude && j.longitude ? buildGoogleMapsUrl(j.latitude, j.longitude) : '')
});
