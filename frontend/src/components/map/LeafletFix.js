import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Ảnh ghim dự phòng dạng SVG Data URI trực tiếp (100% offline, không bao giờ lỗi mạng hay timeout unpkg)
const DEFAULT_PIN_SVG = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="25" height="41" viewBox="0 0 25 41"><path fill="%230f766e" stroke="%23ffffff" stroke-width="1.5" d="M12.5 0C5.6 0 0 5.6 0 12.5c0 9.4 12.5 28.5 12.5 28.5S25 21.9 25 12.5C25 5.6 19.4 0 12.5 0z"/><circle fill="%23ffffff" cx="12.5" cy="12.5" r="4.5"/></svg>';
const DEFAULT_SHADOW_SVG = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="41" height="41" viewBox="0 0 41 41"><ellipse cx="14" cy="36" rx="14" ry="5" fill="%23000000" fill-opacity="0.25"/></svg>';

try {
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.prototype._getIconUrl = () => DEFAULT_PIN_SVG;
} catch {
  // Bỏ qua nếu prototype đã được đóng băng
}

L.Icon.Default.mergeOptions({
  iconRetinaUrl: DEFAULT_PIN_SVG,
  iconUrl: DEFAULT_PIN_SVG,
  shadowUrl: DEFAULT_SHADOW_SVG
});

/**
 * Biểu tượng Ghim công việc (Màu xanh ngọc / đỏ nổi bật)
 */
export const createJobMarkerIcon = (label = '', isSelected = false) => {
  const shortLabel = label.length > 20 ? label.slice(0, 18) + '...' : label;
  const bg = isSelected ? '#b91c1c' : '#0f766e';
  const border = isSelected ? '#fecaca' : '#ccfbf1';

  return L.divIcon({
    className: 'viecgan-job-marker',
    html: `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
        ${shortLabel ? `
          <div style="
            background: ${bg};
            color: #ffffff;
            font-size: 11px;
            font-weight: 700;
            padding: 3px 8px;
            border-radius: 12px;
            white-space: nowrap;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            margin-bottom: 3px;
            border: 1.5px solid ${border};
            max-width: 150px;
            overflow: hidden;
            text-overflow: ellipsis;
            pointer-events: none;
          ">${shortLabel}</div>
        ` : ''}
        <div style="
          width: 28px;
          height: 28px;
          background: ${bg};
          border: 2.5px solid #ffffff;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          box-shadow: 0 3px 10px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="width: 8px; height: 8px; background: #ffffff; border-radius: 50%;"></div>
        </div>
      </div>
    `,
    iconSize: [160, 52],
    iconAnchor: [80, 48],
    popupAnchor: [0, -48]
  });
};

/**
 * Biểu tượng Ghim chọn vị trí (Có thể kéo rê, màu đỏ tươi)
 */
export const createPickerMarkerIcon = (label = 'Kéo ghim đến vị trí làm việc') => {
  return L.divIcon({
    className: 'viecgan-picker-marker',
    html: `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: grab;">
        <div style="
          background: #ef4444;
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 12px;
          white-space: nowrap;
          box-shadow: 0 3px 12px rgba(239, 68, 68, 0.4);
          margin-bottom: 4px;
          border: 1.5px solid #ffffff;
          user-select: none;
        ">📍 ${label}</div>
        <div style="
          width: 32px;
          height: 32px;
          background: #ef4444;
          border: 3px solid #ffffff;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          box-shadow: 0 4px 14px rgba(239, 68, 68, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="width: 9px; height: 9px; background: #ffffff; border-radius: 50%;"></div>
        </div>
      </div>
    `,
    iconSize: [220, 58],
    iconAnchor: [110, 54],
    popupAnchor: [0, -54]
  });
};

/**
 * Biểu tượng Vị trí của Người lao động (Xanh dương, có hiệu ứng lan tỏa)
 */
export const createWorkerMarkerIcon = (label = 'Vị trí của bạn') => {
  return L.divIcon({
    className: 'viecgan-worker-marker',
    html: `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
        <div style="
          background: #2563eb;
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 10px;
          white-space: nowrap;
          box-shadow: 0 2px 8px rgba(37, 99, 235, 0.35);
          margin-bottom: 3px;
          border: 1.5px solid #ffffff;
        ">${label}</div>
        <div style="
          width: 22px;
          height: 22px;
          background: #2563eb;
          border: 3px solid #ffffff;
          border-radius: 50%;
          box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.25), 0 3px 8px rgba(0,0,0,0.2);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="width: 6px; height: 6px; background: #ffffff; border-radius: 50%;"></div>
        </div>
      </div>
    `,
    iconSize: [140, 48],
    iconAnchor: [70, 42],
    popupAnchor: [0, -42]
  });
};

// NGUỒN BẢN ĐỒ TỐC ĐỘ CAO DUY NHẤT (Esri ArcGIS Online - Máy chủ toàn cầu cực nhanh, ổn định 100% tại Việt Nam)
export const ESRI_TILE_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
export const ESRI_ATTRIBUTION = '&copy; <a href="https://www.esri.com" target="_blank" rel="noreferrer">Esri</a> &copy; OpenStreetMap contributors';

export const DEFAULT_TILE_URL = ESRI_TILE_URL;
export const DEFAULT_ATTRIBUTION = ESRI_ATTRIBUTION;

/**
 * THÔNG SỐ CHUẨN TỪ WIKI OPENSTREETMAP VIỆT NAM:
 * {{Place|name=Vietnam|type=country|lat=16|long=106|zoom=6}}
 * {{slippymap | lat = 16 | lon = 106 | zoom = 6 | width = 400 | height = 700}}
 */
// 1. Tâm toàn bộ lãnh thổ Việt Nam (Trung tâm đất nước, zoom 6 bao quát từ Lũng Cú đến Mũi Cà Mau)
export const OSM_VIETNAM_CENTER = {
  lat: 16.0,
  lng: 106.0,
  zoom: 6
};

// 2. Thành phố Hà Nội (Relation OSM: 1903516)
export const OSM_HANOI_CENTER = {
  lat: 21.028511,
  lng: 105.854167,
  zoom: 13
};

// 3. Thành phố Hồ Chí Minh (Relation OSM: 1973756)
export const OSM_HCMC_CENTER = {
  lat: 10.823099,
  lng: 106.629664,
  zoom: 13
};

// Tọa độ mặc định khi tạo việc (Hà Nội: 21.0285, 105.8542)
export const DEFAULT_CENTER = {
  lat: 20.985651,
  lng: 105.797204,
  zoom: 14
};

/**
 * Khung giới hạn bản đồ (maxBounds) bao trọn toàn vẹn lãnh thổ Việt Nam
 * Điểm cực Nam: ~8.0°N (Cà Mau) đến cực Bắc: ~23.8°N (Hà Giang)
 * Điểm cực Tây: ~102.0°E (Điện Biên) đến cực Đông bao gồm cả quần đảo Hoàng Sa & Trường Sa: ~117.5°E
 */
export const VIETNAM_MAP_BOUNDS = [
  [8.0, 102.0],  // Tây Nam (Bao gồm Cà Mau, Vịnh Thái Lan)
  [23.8, 117.5]  // Đông Bắc (Bao gồm Hà Giang, Vịnh Bắc Bộ và quần đảo)
];

// Phạm vi tọa độ lãnh thổ Việt Nam hợp lệ
export const VIETNAM_BOUNDS = {
  minLat: 8.0,
  maxLat: 24.0,
  minLng: 102.0,
  maxLng: 118.0
};

export const isWithinVietnam = (lat, lng) => {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (isNaN(nLat) || isNaN(nLng)) return false;
  return (
    nLat >= VIETNAM_BOUNDS.minLat &&
    nLat <= VIETNAM_BOUNDS.maxLat &&
    nLng >= VIETNAM_BOUNDS.minLng &&
    nLng <= VIETNAM_BOUNDS.maxLng
  );
};

export const toSafeCoords = (lat, lng, defaultCenter = DEFAULT_CENTER) => {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (isNaN(nLat) || isNaN(nLng) || nLat === 0 || nLng === 0) {
    return { lat: defaultCenter.lat, lng: defaultCenter.lng, isValid: false };
  }
  return { lat: nLat, lng: nLng, isValid: true };
};
