import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { useGeocode } from '../../hooks/useGeocode';
import { reverseGeocode } from '../../services/nominatimService';
import {
  createPickerMarkerIcon,
  ESRI_TILE_URL,
  ESRI_ATTRIBUTION,
  OSM_VIETNAM_CENTER,
  OSM_HANOI_CENTER,
  OSM_HCMC_CENTER,
  DEFAULT_CENTER,
  VIETNAM_MAP_BOUNDS,
  isWithinVietnam,
  toSafeCoords
} from './LeafletFix';
import Icon from '../Icon';

/**
 * Tự động tính toán lại kích thước bản đồ khi mount
 */
function MapResizer() {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    const t2 = setTimeout(() => map.invalidateSize(), 300);
    const t3 = setTimeout(() => map.invalidateSize(), 700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [map]);
  return null;
}

/**
 * Xử lý sự kiện click trên bản đồ để chọn tọa độ mới
 */
function MapClickHandler({ onLocationSelect }) {
  useMapEvents({
    click(e) {
      if (e?.latlng && !isNaN(e.latlng.lat) && !isNaN(e.latlng.lng)) {
        onLocationSelect(e.latlng.lat, e.latlng.lng);
      }
    }
  });
  return null;
}

/**
 * Căn giữa bản đồ khi tọa độ thay đổi từ tìm kiếm hoặc GPS
 */
function MapFlyTo({ lat, lng, zoom = 15 }) {
  const map = useMap();
  useEffect(() => {
    if (lat && lng && !isNaN(lat) && !isNaN(lng)) {
      try {
        map.flyTo([lat, lng], zoom, { duration: 0.5 });
      } catch (err) {
        console.warn('MapFlyTo error:', err);
      }
    }
  }, [map, lat, lng, zoom]);
  return null;
}

/**
 * LocationPicker: Bản đồ chọn địa điểm làm việc
 */
export default function LocationPicker({
  value = '',
  latitude = null,
  longitude = null,
  onChange,
  placeholder = 'Nhập số nhà, ngõ ngách, tên đường (VD: 54 Triều Khúc, 165 Cầu Giấy)...',
  height = 300,
  className = ''
}) {
  const [addressText, setAddressText] = useState(value || '');
  
  const initialSafe = toSafeCoords(latitude, longitude);
  const [coords, setCoords] = useState({
    lat: initialSafe.lat,
    lng: initialSafe.lng
  });

  const [isReverseLoading, setIsReverseLoading] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [validationError, setValidationError] = useState('');

  const markerRef = useRef(null);
  const dropdownRef = useRef(null);

  const {
    query,
    setQuery,
    results: searchResults,
    loading: isSearching
  } = useGeocode(350);

  // Tự động đồng bộ tọa độ mặc định ban đầu nếu form chưa có tọa độ
  useEffect(() => {
    if ((!latitude || !longitude) && onChange) {
      const defaultAddr = value || '54 Phố Triều Khúc, Phường Thanh Xuân Nam, Quận Thanh Xuân, Hà Nội';
      onChange(defaultAddr, {
        latitude: DEFAULT_CENTER.lat,
        longitude: DEFAULT_CENTER.lng,
        mapUrl: `https://www.google.com/maps/search/?api=1&query=${DEFAULT_CENTER.lat},${DEFAULT_CENTER.lng}`
      });
      if (!value) {
        setAddressText(defaultAddr);
      }
    }
  }, []);

  // Đồng bộ khi props từ bên ngoài thay đổi
  useEffect(() => {
    if (value && value !== addressText) {
      setAddressText(value);
    }
  }, [value]);

  useEffect(() => {
    if (latitude && longitude) {
      const safe = toSafeCoords(latitude, longitude);
      if (safe.isValid && (safe.lat !== coords.lat || safe.lng !== coords.lng)) {
        setCoords({ lat: safe.lat, lng: safe.lng });
      }
    }
  }, [latitude, longitude]);

  // Đóng dropdown khi bấm ra ngoài
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const emitChange = useCallback((newAddress, newLat, newLng) => {
    const latNum = Number(Number(newLat).toFixed(6));
    const lngNum = Number(Number(newLng).toFixed(6));

    if (!isWithinVietnam(latNum, lngNum)) {
      setValidationError('⚠️ Vị trí đã chọn nằm ngoài lãnh thổ Việt Nam. Vui lòng chọn địa điểm trong nước.');
    } else {
      setValidationError('');
    }

    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${latNum},${lngNum}`;

    if (onChange) {
      onChange(newAddress, {
        latitude: latNum,
        longitude: lngNum,
        mapUrl
      });
    }
  }, [onChange]);

  // Cập nhật vị trí và gọi reverse geocoding
  const handleSelectCoords = useCallback(async (newLat, newLng, customName = null) => {
    if (isNaN(newLat) || isNaN(newLng)) return;
    setCoords({ lat: newLat, lng: newLng });

    if (customName) {
      setAddressText(customName);
      emitChange(customName, newLat, newLng);
      return;
    }

    // Tra cứu ngược địa chỉ từ tọa độ
    setIsReverseLoading(true);
    try {
      const res = await reverseGeocode(newLat, newLng);
      const resolvedAddress = res.displayName || `Vị trí tại (${newLat.toFixed(4)}, ${newLng.toFixed(4)})`;
      setAddressText(resolvedAddress);
      emitChange(resolvedAddress, newLat, newLng);
    } catch {
      const fallback = `Vị trí tọa độ (${newLat.toFixed(5)}, ${newLng.toFixed(5)})`;
      setAddressText(fallback);
      emitChange(fallback, newLat, newLng);
    } finally {
      setIsReverseLoading(false);
    }
  }, [emitChange]);

  // Xử lý sự kiện kéo ghim
  const markerEventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const latLng = marker.getLatLng();
          if (latLng && !isNaN(latLng.lat) && !isNaN(latLng.lng)) {
            handleSelectCoords(latLng.lat, latLng.lng);
          }
        }
      }
    }),
    [handleSelectCoords]
  );

  // Lấy vị trí GPS hiện tại
  const handleUseCurrentGPS = () => {
    if (!navigator.geolocation) {
      alert('Trình duyệt của bạn không hỗ trợ định vị GPS.');
      return;
    }

    setIsLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingGps(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));

        if (!isWithinVietnam(lat, lng)) {
          alert('Vị trí GPS của bạn nằm ngoài lãnh thổ Việt Nam.');
          return;
        }

        handleSelectCoords(lat, lng);
      },
      (err) => {
        setIsLocatingGps(false);
        let msg = 'Không thể lấy vị trí hiện tại.';
        if (err.code === 1) {
          msg = 'Bạn đã từ chối quyền truy cập vị trí. Vui lòng bật quyền truy cập vị trí trên thanh địa chỉ trình duyệt.';
        } else if (err.code === 2) {
          msg = 'Không xác định được mạng hoặc tín hiệu GPS.';
        } else if (err.code === 3) {
          msg = 'Thời gian lấy vị trí GPS quá lâu (timeout).';
        }
        alert(msg);
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const pickerIcon = useMemo(() => {
    return createPickerMarkerIcon(addressText ? addressText.slice(0, 32) : 'Kéo ghim chọn vị trí');
  }, [addressText]);

  return (
    <div className={`viecgan-location-picker ${className}`} style={{ width: '100%' }}>
      {/* Ô tìm kiếm địa chỉ dạng thanh điều khiển */}
      <div ref={dropdownRef} style={{ position: 'relative', marginBottom: 8 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#ffffff',
            border: '1.5px solid #cbd5e1',
            borderRadius: 10,
            padding: '6px 12px',
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
          }}
        >
          <span style={{ fontSize: 16, color: '#0f766e' }}>🔍</span>
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            placeholder={placeholder}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              padding: '4px 0',
              fontSize: 13,
              background: 'transparent'
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setShowDropdown(false);
              }}
              style={{
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                color: '#94a3b8',
                fontSize: 14,
                padding: '2px 6px'
              }}
              title="Xóa tìm kiếm"
            >
              ✕
            </button>
          )}
          {isSearching && (
            <span style={{ fontSize: 11.5, color: '#0f766e', fontWeight: 600 }}>Đang tìm...</span>
          )}
        </div>

        {/* Dropdown danh sách gợi ý địa chỉ */}
        {showDropdown && query.trim().length >= 2 && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              zIndex: 1100,
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: 8,
              boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
              marginTop: 4,
              maxHeight: 240,
              overflowY: 'auto'
            }}
          >
            {searchResults.length === 0 && !isSearching && (
              <div style={{ padding: '10px 14px', fontSize: 12, color: '#64748b' }}>
                💡 Không tìm thấy địa chỉ chính xác. Bạn hãy gõ tên đường/ngõ (VD: <i>Triều Khúc, Cầu Giấy, Tây Sơn</i>) hoặc bấm trực tiếp lên bản đồ bên dưới.
              </div>
            )}

            {searchResults.map((item, idx) => (
              <div
                key={`${item.lat}-${item.lng}-${idx}`}
                onClick={() => {
                  handleSelectCoords(item.lat, item.lng, item.displayName);
                  setShowDropdown(false);
                  setQuery('');
                }}
                style={{
                  padding: '9px 12px',
                  borderBottom: idx < searchResults.length - 1 ? '1px solid #f1f5f9' : 'none',
                  cursor: 'pointer',
                  fontSize: 12.5,
                  color: '#1e293b',
                  lineHeight: 1.4,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  transition: 'background 0.15s'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f0fdfa')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
              >
                <span style={{ color: '#0f766e', marginTop: 1 }}>📍</span>
                <div>
                  <div style={{ fontWeight: 600, color: '#0f172a' }}>{item.displayName}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>{item.fullAddress}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Thông báo lỗi validation nếu chọn ngoài Việt Nam */}
      {validationError && (
        <div
          style={{
            background: '#fee2e2',
            border: '1px solid #f87171',
            borderRadius: 8,
            padding: '8px 12px',
            fontSize: 12,
            color: '#991b1b',
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}
        >
          {validationError}
        </div>
      )}

      {/* Khung bản đồ Leaflet */}
      <div
        style={{
          position: 'relative',
          height: `${height}px`,
          minHeight: `${height}px`,
          width: '100%',
          borderRadius: 12,
          overflow: 'hidden',
          border: '1.5px solid #cbd5e1',
          boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          background: '#f1f5f9'
        }}
      >
        <MapContainer
          center={[coords.lat, coords.lng]}
          zoom={15}
          minZoom={5}
          maxZoom={18}
          maxBounds={VIETNAM_MAP_BOUNDS}
          maxBoundsViscosity={1.0}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%', minHeight: `${height}px` }}
        >
          <TileLayer
            attribution={ESRI_ATTRIBUTION}
            url={ESRI_TILE_URL}
            maxZoom={19}
          />

          <MapResizer />
          <MapFlyTo lat={coords.lat} lng={coords.lng} zoom={15} />

          <MapClickHandler onLocationSelect={handleSelectCoords} />

          {/* Marker chính có thể kéo rê */}
          <Marker
            draggable={true}
            eventHandlers={markerEventHandlers}
            position={[coords.lat, coords.lng]}
            ref={markerRef}
            icon={pickerIcon}
          >
            <Popup minWidth={180}>
              <div style={{ fontSize: 12, padding: 2 }}>
                <b style={{ color: '#ef4444' }}>Vị trí được chọn:</b>
                <div style={{ marginTop: 2, color: '#334155' }}>{addressText}</div>
                <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 4 }}>
                  Tọa độ: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                </div>
              </div>
            </Popup>
          </Marker>
        </MapContainer>

        {/* Thanh công cụ nổi trên bản đồ */}
        <div
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            gap: 6
          }}
        >
          {/* Nút định vị GPS */}
          <button
            type="button"
            onClick={handleUseCurrentGPS}
            disabled={isLocatingGps}
            style={{
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: 8,
              padding: '6px 10px',
              fontSize: 12,
              fontWeight: 600,
              color: '#0f766e',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
            title="Lấy vị trí GPS hiện tại của bạn"
          >
            <Icon name="crosshair" size={14} />
            <span>{isLocatingGps ? 'Đang lấy GPS...' : 'GPS của tôi'}</span>
          </button>

          {/* Phím tắt nhanh đến các vùng trọng điểm theo chuẩn OSM */}
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: 8,
              padding: 2,
              display: 'flex',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
          >
            <button
              type="button"
              onClick={() => handleSelectCoords(OSM_HANOI_CENTER.lat, OSM_HANOI_CENTER.lng, 'Hà Nội')}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#1e293b',
                padding: '4px 6px',
                borderRadius: 6,
                fontSize: 10.5,
                fontWeight: 600,
                cursor: 'pointer'
              }}
              title="Căn giữa Hà Nội (OSM Relation 1903516)"
            >
              Hà Nội
            </button>
            <button
              type="button"
              onClick={() => handleSelectCoords(OSM_HCMC_CENTER.lat, OSM_HCMC_CENTER.lng, 'TP. Hồ Chí Minh')}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#1e293b',
                padding: '4px 6px',
                borderRadius: 6,
                fontSize: 10.5,
                fontWeight: 600,
                cursor: 'pointer'
              }}
              title="Căn giữa TP. Hồ Chí Minh (OSM Relation 1973756)"
            >
              TP.HCM
            </button>
            <button
              type="button"
              onClick={() => handleSelectCoords(OSM_VIETNAM_CENTER.lat, OSM_VIETNAM_CENTER.lng, 'Việt Nam')}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#0f766e',
                padding: '4px 6px',
                borderRadius: 6,
                fontSize: 10.5,
                fontWeight: 700,
                cursor: 'pointer'
              }}
              title="Toàn cảnh Việt Nam (lat=16, lon=106, zoom=6)"
            >
              🇻🇳 Toàn quốc
            </button>
          </div>
        </div>

        {/* Hướng dẫn thao tác ghim ở góc dưới bản đồ */}
        <div
          style={{
            position: 'absolute',
            bottom: 8,
            left: 8,
            zIndex: 1000,
            background: 'rgba(15, 23, 42, 0.8)',
            color: '#ffffff',
            padding: '4px 10px',
            borderRadius: 6,
            fontSize: 11,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 4
          }}
        >
          <span>💡 Bấm lên bản đồ hoặc Kéo ghim đỏ để chọn vị trí chính xác</span>
        </div>
      </div>

      {/* Dòng hiển thị địa chỉ đã chọn kèm ô chỉnh sửa trực tiếp */}
      <div
        style={{
          marginTop: 8,
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          padding: '8px 12px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#0f766e' }}>
            {isReverseLoading ? '⏳ Đang tra cứu địa chỉ...' : '📍 ĐỊA CHỈ ĐÃ CHỌN (BẠN CÓ THỂ SỬA LẠI TÊN SỐ NHÀ):'}
          </span>
          <span style={{ fontSize: 11, color: '#64748b' }}>
            GPS: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
          </span>
        </div>

        <input
          type="text"
          value={addressText}
          onChange={(e) => {
            const val = e.target.value;
            setAddressText(val);
            emitChange(val, coords.lat, coords.lng);
          }}
          placeholder="Nhập địa chỉ rõ ràng (VD: Số 54 Triều Khúc, Thanh Xuân Nam, Hà Nội)"
          style={{
            width: '100%',
            padding: '7px 10px',
            borderRadius: 6,
            border: '1px solid #cbd5e1',
            fontSize: 13,
            background: '#ffffff',
            fontWeight: 500
          }}
        />
      </div>
    </div>
  );
}
