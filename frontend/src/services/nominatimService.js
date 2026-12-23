import { api } from './api';

/**
 * Dịch vụ Geocoding & Reverse Geocoding thông minh cho ViệcGần:
 * 
 * 1. Ưu tiên 1: Sử dụng bộ máy định danh nội bộ Backend (/api/geo/search, /api/geo/reverse)
 *    - Phân tích chi tiết số nhà, ngách, ngõ, tuyến phố, 12 quận nội thành Hà Nội.
 *    - Phản hồi siêu tốc (2-5ms), 100% không phụ thuộc dịch vụ ngoài, không bị chặn bởi nhà mạng Việt Nam.
 * 
 * 2. Ưu tiên 2 (Fallback toàn quốc): Sử dụng Photon Geocoder (dữ liệu OpenStreetMap toàn cầu từ Komoot)
 *    - Không cần API key, hỗ trợ đầy đủ tiếng Việt, không bị chặn mạng tại Việt Nam.
 */

const searchCache = new Map();
const reverseCache = new Map();
const MAX_CACHE_SIZE = 100;

/**
 * Tìm kiếm địa chỉ theo chuỗi từ khóa
 */
export async function searchAddress(query, options = {}) {
  const cleanQuery = String(query || '').trim();
  if (cleanQuery.length < 2) {
    return [];
  }

  const cacheKey = cleanQuery.toLowerCase();
  if (searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey);
  }

  // 1. Thử tìm kiếm qua Backend Geo Service nội bộ
  try {
    const res = await api(`/geo/search?q=${encodeURIComponent(cleanQuery)}`, {
      signal: options.signal
    });

    if (res?.results && Array.isArray(res.results) && res.results.length > 0) {
      const formatted = res.results.map((item) => ({
        lat: Number(item.lat),
        lng: Number(item.lng),
        displayName: item.displayName || item.shortName || cleanQuery,
        fullAddress: item.displayName || `${item.street || ''}, ${item.ward || ''}, ${item.district || ''}, ${item.city || 'Hà Nội'}`.replace(/^,\s*/, ''),
        mapUrl: item.mapUrl
      }));

      saveSearchCache(cacheKey, formatted);
      return formatted;
    }
  } catch (backendErr) {
    if (backendErr.name === 'AbortError') throw backendErr;
    console.warn('[GeoService] Backend search warning, fallback to Photon:', backendErr);
  }

  // 2. Fallback: Tìm kiếm qua Photon OpenStreetMap (Komoot)
  try {
    const photonUrl = new URL('https://photon.komoot.io/api/');
    photonUrl.searchParams.set('q', cleanQuery);
    photonUrl.searchParams.set('limit', String(options.limit || 5));
    photonUrl.searchParams.set('lang', 'vi');

    const res = await fetch(photonUrl.toString(), { signal: options.signal });
    if (res.ok) {
      const data = await res.json();
      const features = data?.features || [];

      const formatted = features.map((f) => {
        const props = f.properties || {};
        const coords = f.geometry?.coordinates || [];
        const lng = coords[0];
        const lat = coords[1];

        const parts = [
          props.housenumber ? `Số ${props.housenumber}` : '',
          props.street || props.name || '',
          props.district || props.suburb || '',
          props.city || props.state || '',
          props.country || 'Việt Nam'
        ].filter(Boolean);

        const displayName = parts.slice(0, 3).join(', ') || props.name || cleanQuery;
        const fullAddress = parts.join(', ');

        return {
          lat: Number(lat),
          lng: Number(lng),
          displayName,
          fullAddress
        };
      }).filter((item) => !isNaN(item.lat) && !isNaN(item.lng));

      if (formatted.length > 0) {
        saveSearchCache(cacheKey, formatted);
        return formatted;
      }
    }
  } catch (photonErr) {
    if (photonErr.name === 'AbortError') throw photonErr;
    console.warn('[GeoService] Photon fallback error:', photonErr);
  }

  return [];
}

/**
 * Tra cứu địa chỉ từ tọa độ (Reverse Geocoding)
 */
export async function reverseGeocode(lat, lng, options = {}) {
  const roundLat = Number(Number(lat).toFixed(6));
  const roundLng = Number(Number(lng).toFixed(6));
  const cacheKey = `${roundLat},${roundLng}`;

  if (reverseCache.has(cacheKey)) {
    return reverseCache.get(cacheKey);
  }

  // 1. Thử reverse qua Backend nội bộ
  try {
    const res = await api(`/geo/reverse?lat=${roundLat}&lng=${roundLng}`, {
      signal: options.signal
    });

    if (res?.location) {
      const loc = res.location;
      const result = {
        lat: Number(loc.lat || roundLat),
        lng: Number(loc.lng || roundLng),
        displayName: loc.displayName || loc.shortName || `Vị trí (${roundLat}, ${roundLng})`,
        fullAddress: loc.displayName || `Tọa độ: ${roundLat}, ${roundLng}`
      };

      saveReverseCache(cacheKey, result);
      return result;
    }
  } catch (backendErr) {
    if (backendErr.name === 'AbortError') throw backendErr;
    console.warn('[GeoService] Backend reverse error:', backendErr);
  }

  // 2. Fallback: Trả về tọa độ hiển thị đẹp
  const fallbackResult = {
    lat: roundLat,
    lng: roundLng,
    displayName: `Vị trí tại (${roundLat.toFixed(4)}, ${roundLng.toFixed(4)})`,
    fullAddress: `Tọa độ GPS: ${roundLat}, ${roundLng}`
  };

  saveReverseCache(cacheKey, fallbackResult);
  return fallbackResult;
}

function saveSearchCache(key, value) {
  if (searchCache.size >= MAX_CACHE_SIZE) {
    const firstKey = searchCache.keys().next().value;
    searchCache.delete(firstKey);
  }
  searchCache.set(key, value);
}

function saveReverseCache(key, value) {
  if (reverseCache.size >= MAX_CACHE_SIZE) {
    const firstKey = reverseCache.keys().next().value;
    reverseCache.delete(firstKey);
  }
  reverseCache.set(key, value);
}

export function clearGeocodeCache() {
  searchCache.clear();
  reverseCache.clear();
}
