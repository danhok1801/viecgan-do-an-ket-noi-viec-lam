import React, { useState, useEffect, useRef } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { api, buildGoogleMapsUrl } from '../services/api';
import Icon from './Icon';

// Tạo biểu tượng Ghim Leaflet (Fallback Engine)
const createDraggableMarkerIcon = () => {
  return L.divIcon({
    className: 'custom-interactive-job-pin',
    html: `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: grab;">
        <div style="
          background: #ef4444; 
          color: #ffffff; 
          font-size: 11px; 
          font-weight: 700; 
          padding: 3px 9px; 
          border-radius: 12px; 
          white-space: nowrap; 
          box-shadow: 0 2px 10px rgba(0,0,0,0.3);
          margin-bottom: 3px;
          border: 1.5px solid #ffffff;
          user-select: none;
          letter-spacing: 0.2px;
        ">📍 Kéo ghim hoặc Bấm vào bản đồ</div>
        <div style="
          width: 30px; 
          height: 30px; 
          background: #ef4444; 
          border: 3px solid #ffffff; 
          border-radius: 50% 50% 50% 0; 
          transform: rotate(-45deg); 
          box-shadow: 0 4px 12px rgba(239, 68, 68, 0.45);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="width: 8px; height: 8px; background: #ffffff; border-radius: 50%;"></div>
        </div>
      </div>
    `,
    iconSize: [200, 56],
    iconAnchor: [100, 52]
  });
};

export default function MapLocationPicker({
  value = '',
  onChange,
  latitude = null,
  longitude = null,
  placeholder = 'Nhập số nhà, ngõ ngách, tên đường (VD: Ngõ 54 Triều Khúc, Ngõ 165 Cầu Giấy, Tây Sơn...)...'
}) {
  const [inputText, setInputText] = useState(value || '');
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [coords, setCoords] = useState({
    lat: latitude ? Number(latitude) : 20.985651,
    lng: longitude ? Number(longitude) : 105.797204
  });

  const [mapLayerType, setMapLayerType] = useState('streets'); // 'streets' | 'satellite'
  const [mapMode, setMapMode] = useState('interactive'); // 'interactive' | 'google_embed'

  // Quản lý Dual-Engine: Google Maps JS API SDK vs Leaflet Google Tiles
  const [apiKey, setApiKey] = useState(() => {
    try {
      const stored = (localStorage.getItem('viecgan_gmaps_api_key') || import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
      // Chỉ nhận Google Maps API key hợp lệ bắt đầu bằng AIzaSy và có độ dài >= 35 ký tự
      if (stored && stored.startsWith('AIzaSy') && stored.length >= 35) {
        return stored;
      }
      // Nếu là chữ nhập nhầm hoặc không đúng chuẩn, tự động dọn dẹp để không làm lỗi bản đồ
      if (localStorage.getItem('viecgan_gmaps_api_key')) {
        localStorage.removeItem('viecgan_gmaps_api_key');
      }
    } catch {
      // Bỏ qua lỗi truy cập storage
    }
    return '';
  });
  const [activeEngine, setActiveEngine] = useState('loading'); // 'google_sdk' | 'leaflet_tiles' | 'loading'
  const [engineStatusNote, setEngineStatusNote] = useState('');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [inputKeyModal, setInputKeyModal] = useState('');

  const searchTimeoutRef = useRef(null);
  const isInternalUpdateRef = useRef(false);
  const mapContainerRef = useRef(null);

  // References cho Leaflet Engine
  const leafletMapRef = useRef(null);
  const leafletMarkerRef = useRef(null);
  const leafletTileRef = useRef(null);

  // References cho Google Maps SDK Engine & Places Services
  const googleMapRef = useRef(null);
  const googleMarkerRef = useRef(null);
  const googlePlacesServiceRef = useRef(null);
  const googleGeocoderRef = useRef(null);
  const googleAutocompleteRef = useRef(null);

  // Đồng bộ props ngoài vào state nội bộ
  useEffect(() => {
    if (!isInternalUpdateRef.current && value !== inputText) {
      setInputText(value || '');
    }
    if (latitude && longitude && (Number(latitude) !== coords.lat || Number(longitude) !== coords.lng)) {
      const newLat = Number(latitude);
      const newLng = Number(longitude);
      setCoords({ lat: newLat, lng: newLng });

      // Cập nhật vị trí ghim tương ứng với engine đang hoạt động
      if (googleMarkerRef.current) {
        googleMarkerRef.current.setPosition({ lat: newLat, lng: newLng });
        googleMapRef.current?.panTo({ lat: newLat, lng: newLng });
      }
      if (leafletMarkerRef.current) {
        leafletMarkerRef.current.setLatLng([newLat, newLng]);
        leafletMapRef.current?.panTo([newLat, newLng]);
      }
    }
  }, [value, latitude, longitude]);

  // Cập nhật tọa độ từ kết quả kéo ghim, click bản đồ, GPS hoặc gợi ý
  const updateCoordinates = async (lat, lng, addressOverride = null) => {
    const formattedLat = Number(Number(lat || 20.985651).toFixed(6));
    const formattedLng = Number(Number(lng || 105.797204).toFixed(6));
    setCoords({ lat: formattedLat, lng: formattedLng });

    if (googleMarkerRef.current) {
      googleMarkerRef.current.setPosition({ lat: formattedLat, lng: formattedLng });
    }
    if (leafletMarkerRef.current) {
      leafletMarkerRef.current.setLatLng([formattedLat, formattedLng]);
    }

    if (addressOverride) {
      isInternalUpdateRef.current = true;
      setInputText(addressOverride);
      onChange?.(addressOverride, {
        latitude: formattedLat,
        longitude: formattedLng,
        mapUrl: buildGoogleMapsUrl(formattedLat, formattedLng, addressOverride)
      });
      setTimeout(() => {
        isInternalUpdateRef.current = false;
      }, 300);
      return;
    }

    setIsSearching(true);
    try {
      const res = await api(`/geo/reverse?lat=${formattedLat}&lng=${formattedLng}`);
      const loc = res.location;
      const addr = loc?.displayName || `Tọa độ: ${formattedLat}, ${formattedLng}`;
      isInternalUpdateRef.current = true;
      setInputText(addr);
      onChange?.(addr, {
        latitude: formattedLat,
        longitude: formattedLng,
        mapUrl: buildGoogleMapsUrl(formattedLat, formattedLng, addr)
      });
      setTimeout(() => {
        isInternalUpdateRef.current = false;
      }, 300);
    } catch {
      const genericAddr = `Tọa độ: ${formattedLat}, ${formattedLng}`;
      setInputText(genericAddr);
      onChange?.(genericAddr, {
        latitude: formattedLat,
        longitude: formattedLng,
        mapUrl: buildGoogleMapsUrl(formattedLat, formattedLng, genericAddr)
      });
    } finally {
      setIsSearching(false);
    }
  };

  // =========================================================================
  // KHỞI TẠO BẢN ĐỒ: THỬ GOOGLE MAPS JS SDK (NẾU CÓ KEY) -> FALLBACK LEAFLET
  // =========================================================================
  useEffect(() => {
    if (mapMode !== 'interactive' || !mapContainerRef.current) return;

    let isSubscribed = true;

    function safeCleanupMap() {
      if (leafletMapRef.current) {
        try {
          leafletMapRef.current.off();
          leafletMapRef.current.remove();
        } catch (e) {
          // ignore
        }
        leafletMapRef.current = null;
        leafletMarkerRef.current = null;
        leafletTileRef.current = null;
      }
      googleMapRef.current = null;
      googleMarkerRef.current = null;
      googlePlacesServiceRef.current = null;
      googleGeocoderRef.current = null;
      googleAutocompleteRef.current = null;

      if (mapContainerRef.current) {
        try {
          delete mapContainerRef.current._leaflet_id;
        } catch (e) {}
        mapContainerRef.current.innerHTML = '';
      }
    }

    // Dọn dẹp bản đồ cũ trước khi dựng lại
    safeCleanupMap();

    // 1. Nếu có API Key hợp lệ chuẩn Google (AIzaSy...), thử khởi tạo Official Google Maps JavaScript API
    if (apiKey && apiKey.startsWith('AIzaSy') && apiKey.length >= 35) {
      window.gm_authFailure = () => {
        console.warn('Google Maps gm_authFailure. Tự động chuyển về Leaflet Google Tiles.');
        if (isSubscribed) {
          initLeafletEngine('Google Maps API chưa kích hoạt hoặc bị giới hạn. Đã chuyển sang Bản đồ ViệcGần.');
        }
      };

      try {
        const loader = new Loader({
          apiKey: apiKey,
          version: 'weekly',
          libraries: ['places']
        });

        loader
          .load()
          .then(() => {
            if (!isSubscribed || !mapContainerRef.current) return;

            try {
              const currentLat = Number(coords?.lat || 20.985651);
              const currentLng = Number(coords?.lng || 105.797204);

              const gMap = new window.google.maps.Map(mapContainerRef.current, {
                center: { lat: currentLat, lng: currentLng },
                zoom: 17,
                mapTypeControl: false,
                streetViewControl: false,
                fullscreenControl: false,
                zoomControl: true,
                mapTypeId:
                  mapLayerType === 'satellite'
                    ? window.google.maps.MapTypeId.HYBRID
                    : window.google.maps.MapTypeId.ROADMAP
              });

              const gMarker = new window.google.maps.Marker({
                position: { lat: currentLat, lng: currentLng },
                map: gMap,
                draggable: true,
                title: 'Kéo ghim hoặc bấm vào bản đồ để chọn vị trí'
              });

              gMarker.addListener('dragend', (e) => {
                const pLat = e.latLng.lat();
                const pLng = e.latLng.lng();
                updateCoordinates(pLat, pLng);
              });

              gMap.addListener('click', (e) => {
                const pLat = e.latLng.lat();
                const pLng = e.latLng.lng();
                gMarker.setPosition({ lat: pLat, lng: pLng });
                updateCoordinates(pLat, pLng);
              });

              googleMapRef.current = gMap;
              googleMarkerRef.current = gMarker;
              if (window.google?.maps?.places) {
                googlePlacesServiceRef.current = new window.google.maps.places.PlacesService(gMap);
                googleAutocompleteRef.current = new window.google.maps.places.AutocompleteService();
              }
              if (window.google?.maps) {
                googleGeocoderRef.current = new window.google.maps.Geocoder();
              }
              setActiveEngine('google_sdk');
              setEngineStatusNote('Đang chạy Google Maps JavaScript API chính thức (Siêu nét)');
            } catch (createErr) {
              console.warn('Google Maps map instance creation failed:', createErr);
              initLeafletEngine();
            }
          })
          .catch((err) => {
            console.warn('Google Maps SDK load failed, falling back to Leaflet Google layer:', err);
            if (!isSubscribed) return;
            initLeafletEngine('Đã tự động chuyển sang Bản đồ ViệcGần mượt mà.');
          });
      } catch (loaderErr) {
        console.warn('Google Maps Loader failed:', loaderErr);
        initLeafletEngine();
      }
    } else {
      // 2. Không có API Key hoặc key không hợp lệ -> Chạy ngay Leaflet Engine với Google Tiles (Hoàn toàn miễn phí, mượt mà)
      initLeafletEngine();
    }

    function initLeafletEngine(note = '') {
      if (!isSubscribed || !mapContainerRef.current) return;
      safeCleanupMap();

      try {
        const currentLat = Number(coords?.lat || 20.985651);
        const currentLng = Number(coords?.lng || 105.797204);

        const map = L.map(mapContainerRef.current, {
          center: [currentLat, currentLng],
          zoom: 17,
          zoomControl: false,
          attributionControl: false
        });

        const tileUrl =
          mapLayerType === 'satellite'
            ? 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'
            : 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';

        const tileLayer = L.tileLayer(tileUrl, {
          maxZoom: 20,
          subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
        }).addTo(map);
        leafletTileRef.current = tileLayer;

        const marker = L.marker([currentLat, currentLng], {
          icon: createDraggableMarkerIcon(),
          draggable: true,
          autoPan: true
        }).addTo(map);

        marker.on('dragend', (e) => {
          const position = e.target.getLatLng();
          updateCoordinates(position.lat, position.lng);
        });

        map.on('click', (e) => {
          marker.setLatLng(e.latlng);
          updateCoordinates(e.latlng.lat, e.latlng.lng);
        });

        L.control.zoom({ position: 'bottomright' }).addTo(map);

        leafletMapRef.current = map;
        leafletMarkerRef.current = marker;
        setActiveEngine('leaflet_tiles');
        setEngineStatusNote(note || 'Bản đồ vệ tinh & đường phố Google Maps (Mượt mà 100%)');

        setTimeout(() => {
          if (isSubscribed && leafletMapRef.current) {
            leafletMapRef.current.invalidateSize();
          }
        }, 200);
        setTimeout(() => {
          if (isSubscribed && leafletMapRef.current) {
            leafletMapRef.current.invalidateSize();
          }
        }, 600);
      } catch (leafletErr) {
        console.error('Leaflet init safe error:', leafletErr);
      }
    }

    return () => {
      isSubscribed = false;
      safeCleanupMap();
    };
  }, [mapMode, apiKey]);

  // Đổi tile layer hoặc mapTypeId khi người dùng chọn Đường phố / Vệ tinh
  useEffect(() => {
    if (activeEngine === 'google_sdk' && googleMapRef.current && window.google) {
      googleMapRef.current.setMapTypeId(
        mapLayerType === 'satellite'
          ? window.google.maps.MapTypeId.HYBRID
          : window.google.maps.MapTypeId.ROADMAP
      );
    } else if (activeEngine === 'leaflet_tiles' && leafletMapRef.current) {
      if (leafletTileRef.current) {
        leafletMapRef.current.removeLayer(leafletTileRef.current);
      }
      const tileUrl =
        mapLayerType === 'satellite'
          ? 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'
          : 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';

      const tileLayer = L.tileLayer(tileUrl, {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
      }).addTo(leafletMapRef.current);
      leafletTileRef.current = tileLayer;
    }
  }, [mapLayerType, activeEngine]);

  // Hàm trỏ bản đồ chính xác đến vị trí địa chỉ (Phóng to cận cảnh mức 18 nhìn rõ nóc nhà / ngõ ngách)
  const applyLocationSelected = (newLat, newLng, address) => {
    const formattedLat = Number(Number(newLat || coords?.lat || 20.985651).toFixed(6));
    const formattedLng = Number(Number(newLng || coords?.lng || 105.797204).toFixed(6));
    setCoords({ lat: formattedLat, lng: formattedLng });
    isInternalUpdateRef.current = true;
    setInputText(address);
    setShowDropdown(false);
    setSuggestions([]);

    if (googleMarkerRef.current) {
      googleMarkerRef.current.setPosition({ lat: formattedLat, lng: formattedLng });
      googleMapRef.current?.panTo({ lat: formattedLat, lng: formattedLng });
      googleMapRef.current?.setZoom(18);
    }
    if (leafletMarkerRef.current) {
      leafletMarkerRef.current.setLatLng([formattedLat, formattedLng]);
      leafletMapRef.current?.flyTo([formattedLat, formattedLng], 18, { duration: 0.8 });
    }

    onChange?.(address, {
      latitude: formattedLat,
      longitude: formattedLng,
      mapUrl: buildGoogleMapsUrl(formattedLat, formattedLng, address)
    });

    setTimeout(() => {
      isInternalUpdateRef.current = false;
    }, 300);
  };

  // Tìm kiếm gợi ý địa chỉ tự động (Kết hợp Google Places Autocomplete & Hệ thống địa phương ViệcGần)
  const handleInputChange = (e) => {
    const text = e.target.value;
    isInternalUpdateRef.current = true;
    setInputText(text);
    setShowDropdown(true);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (text.trim().length >= 2) {
      setIsSearching(true);
      searchTimeoutRef.current = setTimeout(async () => {
        // A. Thử gọi Google Places Autocomplete nếu SDK Google đã sẵn sàng
        if (googleAutocompleteRef.current && window.google?.maps) {
          try {
            googleAutocompleteRef.current.getPlacePredictions(
              {
                input: text.trim(),
                componentRestrictions: { country: 'vn' },
                bounds: new window.google.maps.LatLngBounds(
                  new window.google.maps.LatLng(20.9300, 105.7000),
                  new window.google.maps.LatLng(21.1200, 105.9400)
                )
              },
              (predictions, status) => {
                if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions && predictions.length > 0) {
                  const gList = predictions.map((p) => ({
                    displayName: p.description,
                    shortName: p.structured_formatting?.main_text || p.description,
                    place_id: p.place_id,
                    isGooglePlace: true
                  }));
                  setSuggestions(gList);
                  setIsSearching(false);
                } else {
                  fetchBackendSuggestions(text.trim());
                }
              }
            );
            return;
          } catch {
            // Fallback
          }
        }

        fetchBackendSuggestions(text.trim());
      }, 250);
    } else {
      setSuggestions([]);
      setIsSearching(false);
      onChange?.(text, {
        latitude: coords.lat,
        longitude: coords.lng,
        mapUrl: buildGoogleMapsUrl(coords.lat, coords.lng, text)
      });
      setTimeout(() => {
        isInternalUpdateRef.current = false;
      }, 300);
    }
  };

  const fetchBackendSuggestions = async (cleanText) => {
    try {
      const res = await api(`/geo/search?q=${encodeURIComponent(cleanText)}`);
      const list = res.results || [];
      setSuggestions(list);
    } catch {
      setSuggestions([]);
    } finally {
      setIsSearching(false);
      setTimeout(() => {
        isInternalUpdateRef.current = false;
      }, 300);
    }
  };

  // Chọn địa chỉ từ danh sách gợi ý (Nếu là Google Place -> Geocode chi tiết để trỏ chính xác nóc nhà)
  const handleSelectSuggestion = (item) => {
    if (item.place_id && googleGeocoderRef.current) {
      setIsSearching(true);
      googleGeocoderRef.current.geocode({ placeId: item.place_id }, (results, status) => {
        setIsSearching(false);
        if (status === 'OK' && results?.[0]?.geometry?.location) {
          const loc = results[0].geometry.location;
          applyLocationSelected(loc.lat(), loc.lng(), results[0].formatted_address || item.displayName);
        } else {
          applyLocationSelected(item.lat, item.lng, item.displayName);
        }
      });
      return;
    }
    applyLocationSelected(item.lat, item.lng, item.displayName);
  };

  // Tìm kiếm tức thì khi nhấn Enter hoặc bấm nút "Tìm"
  const handleExplicitSearch = async () => {
    const text = inputText.trim();
    if (!text) return;

    // Nếu đang có danh sách gợi ý mở sẵn -> chọn mục đầu tiên
    if (suggestions.length > 0) {
      handleSelectSuggestion(suggestions[0]);
      return;
    }

    setIsSearching(true);

    // 1. Thử dùng Google Geocoder trực tiếp
    if (googleGeocoderRef.current && window.google?.maps) {
      try {
        googleGeocoderRef.current.geocode(
          {
            address: text + ', Hà Nội, Việt Nam',
            bounds: new window.google.maps.LatLngBounds(
              new window.google.maps.LatLng(20.9300, 105.7000),
              new window.google.maps.LatLng(21.1200, 105.9400)
            )
          },
          (results, status) => {
            if (status === 'OK' && results?.[0]?.geometry?.location) {
              const loc = results[0].geometry.location;
              setIsSearching(false);
              applyLocationSelected(loc.lat(), loc.lng(), results[0].formatted_address || text);
              return;
            }
            fallbackBackendSearch(text);
          }
        );
        return;
      } catch {
        // Fallback
      }
    }

    fallbackBackendSearch(text);
  };

  const fallbackBackendSearch = async (cleanText) => {
    try {
      const res = await api(`/geo/search?q=${encodeURIComponent(cleanText)}`);
      const list = res.results || [];
      if (list.length > 0) {
        const top = list[0];
        applyLocationSelected(top.lat, top.lng, top.displayName);
      } else {
        alert(`Không tìm thấy địa điểm "${cleanText}". Bạn có thể kéo ghim trực tiếp trên bản đồ để chọn vị trí mong muốn!`);
      }
    } catch {
      //
    } finally {
      setIsSearching(false);
    }
  };

  // Lấy vị trí GPS của thiết bị (Giới hạn trong 12 quận nội thành Hà Nội)
  const handleUseCurrentGPS = () => {
    if (!navigator.geolocation) {
      alert('Trình duyệt của bạn không hỗ trợ định vị GPS.');
      return;
    }

    setIsSearching(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const rawLat = Number(pos.coords.latitude.toFixed(6));
        const rawLng = Number(pos.coords.longitude.toFixed(6));

        try {
          const res = await api(`/geo/reverse?lat=${rawLat}&lng=${rawLng}`);
          const loc = res.location || {};
          const finalLat = Number(loc.lat || rawLat);
          const finalLng = Number(loc.lng || rawLng);
          const display = loc.displayName || `Tọa độ: ${finalLat}, ${finalLng}`;

          updateCoordinates(finalLat, finalLng, display);

          if (googleMapRef.current) googleMapRef.current.panTo({ lat: finalLat, lng: finalLng });
          if (leafletMapRef.current) leafletMapRef.current.panTo([finalLat, finalLng]);

          const isClamped = rawLat < 20.9300 || rawLat > 21.1200 || rawLng < 105.7000 || rawLng > 105.9400;
          if (isClamped) {
            alert('Lưu ý: Tọa độ GPS của bạn nằm ngoài 12 quận nội thành Hà Nội. Hệ thống ViệcGần đã tự động ghim vị trí về quận nội thành Hà Nội gần nhất.');
          }
        } catch {
          updateCoordinates(rawLat, rawLng);
        } finally {
          setIsSearching(false);
        }
      },
      (err) => {
        console.warn('GPS error:', err);
        setIsSearching(false);
        alert('Không thể lấy tọa độ tự động (do trình duyệt chưa được cấp quyền truy cập vị trí). Bạn có thể gõ số nhà, ngõ ngách vào ô tìm kiếm hoặc kéo ghim trực tiếp trên bản đồ!');
      },
      { timeout: 10000, enableHighAccuracy: true, maximumAge: 60000 }
    );
  };

  // Căn giữa lại bản đồ vào vị trí ghim hiện tại
  const handleCenterToPin = () => {
    if (googleMapRef.current) {
      googleMapRef.current.panTo({ lat: coords.lat, lng: coords.lng });
    }
    if (leafletMapRef.current) {
      leafletMapRef.current.panTo([coords.lat, coords.lng]);
    }
  };

  // Lưu Google Maps API Key
  const handleSaveApiKey = () => {
    const clean = inputKeyModal.trim();
    if (clean) {
      if (!clean.startsWith('AIzaSy') || clean.length < 35) {
        alert('Mã API Key không đúng định dạng! Google Maps API Key luôn bắt đầu bằng "AIzaSy" (khoảng 39 ký tự). Hệ thống sẽ chuyển về Bản đồ miễn phí ViệcGần.');
        localStorage.removeItem('viecgan_gmaps_api_key');
        setApiKey('');
        setInputKeyModal('');
        setShowKeyModal(false);
        return;
      }
      localStorage.setItem('viecgan_gmaps_api_key', clean);
      setApiKey(clean);
      setShowKeyModal(false);
    } else {
      localStorage.removeItem('viecgan_gmaps_api_key');
      setApiKey('');
      setInputKeyModal('');
      setShowKeyModal(false);
    }
  };

  const handleClearApiKey = () => {
    localStorage.removeItem('viecgan_gmaps_api_key');
    setApiKey('');
    setInputKeyModal('');
    setShowKeyModal(false);
  };

  const googleMapsUrl = buildGoogleMapsUrl(coords.lat, coords.lng, inputText || 'Hà Nội');
  const googleEmbedUrl = `https://maps.google.com/maps?q=${coords.lat},${coords.lng}&z=16&output=embed`;

  return (
    <div className="mapLocationPickerWrap" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Ô NHẬP ĐỊA CHỈ VÀ THANH GỢI Ý TỰ ĐỘNG */}
      <div style={{ position: 'relative' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: '#ffffff',
            border: '1.5px solid var(--brand, #0f766e)',
            borderRadius: 10,
            padding: '2px 10px',
            boxShadow: '0 2px 8px rgba(15, 118, 110, 0.08)'
          }}
        >
          <span style={{ fontSize: 16, marginRight: 8, color: '#ef4444' }}>📍</span>
          <input
            type="text"
            value={inputText}
            onChange={handleInputChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleExplicitSearch();
              }
            }}
            onFocus={() => {
              if (suggestions.length > 0) setShowDropdown(true);
            }}
            placeholder={placeholder}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              padding: '10px 4px',
              fontSize: 13,
              fontWeight: 500,
              color: '#0f172a'
            }}
          />

          {isSearching && (
            <span style={{ fontSize: 11, color: '#64748b', marginRight: 6 }}>Đang định vị...</span>
          )}

          {inputText && (
            <button
              type="button"
              onClick={() => {
                setInputText('');
                setSuggestions([]);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                padding: '4px 6px',
                fontSize: 14
              }}
            >
              ✕
            </button>
          )}

          <button
            type="button"
            onClick={handleExplicitSearch}
            title="Tìm kiếm và trỏ bản đồ chính xác đến địa chỉ / số nhà này"
            style={{
              marginLeft: 4,
              padding: '6px 12px',
              background: '#0f766e',
              border: 'none',
              borderRadius: 6,
              color: '#ffffff',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <span>🔍</span>
            <span>Tìm vị trí</span>
          </button>

          <button
            type="button"
            onClick={handleUseCurrentGPS}
            title="Lấy vị trí GPS hiện tại của thiết bị"
            style={{
              marginLeft: 4,
              padding: '6px 10px',
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: 6,
              color: '#15803d',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <Icon name="crosshair" size={13} />
            <span>Định vị tôi</span>
          </button>
        </div>

        {/* DROPDOWN GỢI Ý ĐỊA CHỈ */}
        {showDropdown && suggestions.length > 0 && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              background: '#ffffff',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
              marginTop: 6,
              zIndex: 9999,
              maxHeight: 240,
              overflowY: 'auto'
            }}
          >
            {suggestions.map((item, idx) => (
              <div
                key={idx}
                onClick={() => handleSelectSuggestion(item)}
                style={{
                  padding: '10px 14px',
                  borderBottom: idx < suggestions.length - 1 ? '1px solid #f1f5f9' : 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  transition: 'background 0.15s'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
              >
                <span style={{ fontSize: 16, marginTop: 1, color: '#ef4444' }}>📍</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <b style={{ fontSize: 13, color: '#0f172a' }}>{item.shortName || item.displayName}</b>
                    {item.isGooglePlace && (
                      <span style={{ fontSize: 10, background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: 4, padding: '1px 5px', whiteSpace: 'nowrap' }}>
                        Google Maps
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 11, color: '#64748b', marginTop: 2, display: 'block' }}>
                    {item.displayName}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* THANH XÁC NHẬN VỊ TRÍ ĐÃ TRỎ TRÊN BẢN ĐỒ */}
      {inputText && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            padding: '5px 10px',
            fontSize: 11
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
            <span style={{ color: '#ef4444', fontWeight: 700 }}>🎯 Vị trí ghim:</span>
            <span style={{ color: '#0f172a', fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
              {inputText}
            </span>
          </div>
          <span style={{ color: '#0f766e', fontWeight: 600, whiteSpace: 'nowrap', marginLeft: 8 }}>
            Tọa độ: {Number(coords?.lat || 20.985651).toFixed(6)}, {Number(coords?.lng || 105.797204).toFixed(6)}
          </span>
        </div>
      )}

      {/* THANH ĐIỀU HƯỚNG BẢN ĐỒ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, padding: '0 2px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setMapMode('interactive')}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: 'none',
              background: mapMode === 'interactive' ? '#0f766e' : '#f1f5f9',
              color: mapMode === 'interactive' ? '#ffffff' : '#475569',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            📍 Kéo ghim & Bấm chọn
          </button>

          <button
            type="button"
            onClick={() => setMapMode('google_embed')}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: 'none',
              background: mapMode === 'google_embed' ? '#0f766e' : '#f1f5f9',
              color: mapMode === 'google_embed' ? '#ffffff' : '#475569',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            🌐 Google Maps Xem trước
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {mapMode === 'interactive' && (
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                onClick={() => setMapLayerType('streets')}
                style={{
                  padding: '3px 8px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  background: mapLayerType === 'streets' ? '#e2e8f0' : '#ffffff',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  color: '#334155'
                }}
              >
                Đường phố
              </button>
              <button
                type="button"
                onClick={() => setMapLayerType('satellite')}
                style={{
                  padding: '3px 8px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  background: mapLayerType === 'satellite' ? '#e2e8f0' : '#ffffff',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  color: '#334155'
                }}
              >
                Vệ tinh
              </button>
              <button
                type="button"
                onClick={handleCenterToPin}
                title="Căn giữa lại vào điểm đã ghim"
                style={{
                  padding: '3px 8px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  color: '#0f766e'
                }}
              >
                🎯 Về ghim
              </button>
            </div>
          )}

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 11.5,
              color: '#2563eb',
              textDecoration: 'none',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              padding: '3px 6px'
            }}
          >
            <span>Google Maps</span>
            <span>↗</span>
          </a>
        </div>
      </div>

      {/* KHUNG HIỂN THỊ BẢN ĐỒ TƯƠNG TÁC (GOOGLE MAPS SDK / LEAFLET / EMBED) */}
      <div
        style={{
          borderRadius: 12,
          overflow: 'hidden',
          border: '1.5px solid #cbd5e1',
          position: 'relative',
          background: '#f8fafc',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
        }}
      >
        {mapMode === 'interactive' ? (
          <div>
            {/* Thanh hướng dẫn nổi bật trực tiếp phía trên bản đồ */}
            <div
              style={{
                position: 'absolute',
                top: 8,
                left: 8,
                right: 8,
                zIndex: 1000,
                background: 'rgba(15, 23, 42, 0.88)',
                backdropFilter: 'blur(4px)',
                color: '#ffffff',
                padding: '6px 12px',
                borderRadius: 8,
                fontSize: 11,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                pointerEvents: 'none',
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
              }}
            >
              <span>👆 Bấm vào bất kỳ đâu hoặc kéo ghim để chọn đúng vị trí ngõ ngách</span>
              <span style={{ color: '#4ade80', fontSize: 10 }}>✓ Tự động đồng bộ</span>
            </div>

            <div
              ref={mapContainerRef}
              style={{
                width: '100%',
                height: 260,
                background: '#f1f5f9'
              }}
            />
          </div>
        ) : (
          <iframe
            title="Google Maps Direct View"
            src={googleEmbedUrl}
            width="100%"
            height="260"
            style={{ border: 0, display: 'block' }}
            loading="lazy"
          />
        )}

        {/* Thanh công cụ thông tin dưới chân bản đồ */}
        <div
          style={{
            padding: '8px 14px',
            background: '#ffffff',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 11,
            color: '#64748b',
            flexWrap: 'wrap',
            gap: 6
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: '#ef4444', fontWeight: 700 }}>📍 Điểm ghim:</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>
              {Number(coords?.lat || 20.985651).toFixed(6)}, {Number(coords?.lng || 105.797204).toFixed(6)}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: '#0f766e', fontWeight: 600 }}>
              {engineStatusNote || '✓ Đã đồng bộ tọa độ chính xác'}
            </span>
            <button
              type="button"
              onClick={() => {
                setInputKeyModal(apiKey);
                setShowKeyModal(true);
              }}
              title="Cấu hình Google Maps API Key"
              style={{
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                fontSize: 11,
                cursor: 'pointer',
                padding: '2px 4px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2
              }}
            >
              <span>⚙️</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODAL CÀI ĐẶT GOOGLE MAPS API KEY */}
      {showKeyModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            backdropFilter: 'blur(4px)',
            zIndex: 100000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
          onClick={() => setShowKeyModal(false)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: 14,
              padding: 24,
              maxWidth: 480,
              width: '100%',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              border: '1px solid #e2e8f0'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 20 }}>🔑</span>
                <b style={{ fontSize: 16, color: '#0f172a' }}>Cấu hình Google Maps API Key</b>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                style={{ border: 'none', background: 'none', fontSize: 18, color: '#94a3b8', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.6, margin: '0 0 12px' }}>
              Nếu bạn có Google Maps API Key (từ <b>Google Cloud Console</b> đã bật <i>Maps JavaScript API</i>), hãy dán vào đây để trải nghiệm bản đồ vector sắc nét và mượt mà nhất.
            </p>

            <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 14 }}>
              <span style={{ fontSize: 11.5, color: '#64748b', display: 'block', marginBottom: 6 }}>
                💡 <b>Lưu ý:</b> Nếu để trống hoặc chưa có key, hệ thống tự động chạy <b>Bản đồ Vệ tinh & Đường phố ViệcGần</b> (hoàn toàn miễn phí, không giới hạn).
              </span>
            </div>

            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Mã Google Maps API Key:
            </label>
            <input
              type="text"
              value={inputKeyModal}
              onChange={(e) => setInputKeyModal(e.target.value)}
              placeholder="VD: AIzaSyD..."
              style={{
                width: '100%',
                padding: '9px 12px',
                border: '1.5px solid #cbd5e1',
                borderRadius: 8,
                fontSize: 13,
                outline: 'none',
                fontFamily: 'monospace',
                marginBottom: 16
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              {apiKey ? (
                <button
                  type="button"
                  onClick={handleClearApiKey}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1px solid #fca5a5',
                    background: '#fef2f2',
                    color: '#b91c1c',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Xóa Key & Dùng bản đồ miễn phí
                </button>
              ) : <div></div>}

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setShowKeyModal(false)}
                  className="outlineBtn"
                  style={{ padding: '8px 14px', fontSize: 12.5 }}
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleSaveApiKey}
                  className="primaryBtn"
                  style={{ padding: '8px 16px', fontSize: 12.5, fontWeight: 700 }}
                >
                  Lưu & Áp dụng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
