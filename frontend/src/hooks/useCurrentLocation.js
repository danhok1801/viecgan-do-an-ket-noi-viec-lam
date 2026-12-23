import { useState, useCallback } from 'react';
import { reverseGeocode } from '../services/nominatimService';
import { DEFAULT_CENTER, isWithinVietnam } from '../components/map/LeafletFix';

/**
 * Hook lấy vị trí GPS hiện tại của người dùng.
 * 
 * Xử lý chu đáo các trường hợp bất thường:
 * - Trình duyệt không hỗ trợ Geolocation.
 * - Người dùng từ chối cấp quyền vị trí (PERMISSION_DENIED).
 * - Mất tín hiệu định vị / vị trí không khả dụng (POSITION_UNAVAILABLE).
 * - Quá thời gian chờ (TIMEOUT).
 * - Vị trí nằm ngoài Việt Nam -> fallback an toàn về tọa độ mặc định.
 */
export function useCurrentLocation(options = {}) {
  const [coords, setCoords] = useState({
    lat: options.defaultLat || DEFAULT_CENTER.lat,
    lng: options.defaultLng || DEFAULT_CENTER.lng
  });
  const [address, setAddress] = useState(
    options.defaultAddress || '54 Phố Triều Khúc, Phường Thanh Xuân Nam, Quận Thanh Xuân, Hà Nội'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isGpsActive, setIsGpsActive] = useState(false);

  const requestLocation = useCallback(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setError('Trình duyệt của bạn không hỗ trợ chức năng định vị GPS.');
      return;
    }

    setLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const rawLat = Number(pos.coords.latitude.toFixed(6));
        const rawLng = Number(pos.coords.longitude.toFixed(6));

        // Kiểm tra vị trí có nằm trong lãnh thổ Việt Nam
        if (!isWithinVietnam(rawLat, rawLng)) {
          setError('Vị trí GPS hiện tại của bạn nằm ngoài lãnh thổ Việt Nam. Hệ thống sử dụng vị trí mặc định tại Hà Nội.');
          setLoading(false);
          return;
        }

        setCoords({ lat: rawLat, lng: rawLng });
        setIsGpsActive(true);

        try {
          const rev = await reverseGeocode(rawLat, rawLng);
          if (rev?.displayName) {
            setAddress(rev.displayName);
          } else {
            setAddress(`Tọa độ: ${rawLat}, ${rawLng}`);
          }
        } catch {
          setAddress(`Tọa độ: ${rawLat}, ${rawLng}`);
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        setLoading(false);
        setIsGpsActive(false);

        let userFriendlyMsg = 'Không thể lấy vị trí hiện tại.';
        switch (err.code) {
          case 1: // PERMISSION_DENIED
            userFriendlyMsg = 'Bạn đã từ chối quyền truy cập vị trí. Hãy nhấn vào biểu tượng ổ khóa/vị trí trên thanh địa chỉ trình duyệt để Bật quyền vị trí, hoặc nhập địa chỉ thủ công bên dưới.';
            break;
          case 2: // POSITION_UNAVAILABLE
            userFriendlyMsg = 'Không xác định được tín hiệu GPS hoặc mạng định vị. Bạn có thể chọn địa điểm thủ công trên bản đồ.';
            break;
          case 3: // TIMEOUT
            userFriendlyMsg = 'Quá thời gian xác định vị trí. Vui lòng bấm thử lại hoặc chọn thủ công.';
            break;
          default:
            userFriendlyMsg = err.message || 'Lỗi không xác định khi lấy vị trí.';
        }
        setError(userFriendlyMsg);
      },
      {
        timeout: 10000,
        enableHighAccuracy: true,
        maximumAge: 60000
      }
    );
  }, []);

  return {
    coords,
    setCoords,
    address,
    setAddress,
    loading,
    error,
    isGpsActive,
    requestLocation
  };
}
