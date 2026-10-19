import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { buildGoogleMapsUrl, buildDirectionsUrl } from '../services/api';
import Icon from './Icon';

// Tạo biểu tượng Ghim bản đồ cho nơi làm việc
const createJobPinIcon = (companyName) => {
  return L.divIcon({
    className: 'custom-job-pin',
    html: `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
        <div style="
          background: #0f766e; 
          color: #fff; 
          font-size: 11px; 
          font-weight: 700; 
          padding: 3px 8px; 
          border-radius: 12px; 
          white-space: nowrap; 
          box-shadow: 0 2px 8px rgba(0,0,0,0.25);
          margin-bottom: 4px;
          border: 1.5px solid #fff;
          max-width: 160px;
          overflow: hidden;
          text-overflow: ellipsis;
        ">${companyName || 'Nơi làm việc'}</div>
        <div style="
          width: 30px; 
          height: 30px; 
          background: #0f766e; 
          border: 3px solid #ffffff; 
          border-radius: 50% 50% 50% 0; 
          transform: rotate(-45deg); 
          box-shadow: 0 4px 10px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="width: 8px; height: 8px; background: #fff; border-radius: 50%;"></div>
        </div>
      </div>
    `,
    iconSize: [40, 56],
    iconAnchor: [20, 52]
  });
};

export default function JobLocationMapPreview({
  job,
  workerCoords = null
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const lat = job.latitude ? Number(job.latitude) : 20.985651;
  const lng = job.longitude ? Number(job.longitude) : 105.797204;
  const distance = Number(job.distance || 0);

  const [previewMode, setPreviewMode] = React.useState('google'); // 'google' | 'leaflet'

  useEffect(() => {
    if (!mapContainerRef.current || previewMode !== 'leaflet') return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [lat, lng],
        zoom: 15,
        zoomControl: false,
        attributionControl: false,
        scrollWheelZoom: false
      });

      // Dùng CartoDB Voyager để hiển thị cực nét tên đường phố tiếng Việt và load tức thì
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        subdomains: ['a', 'b', 'c', 'd']
      }).addTo(map);

      // Ghim nơi làm việc
      L.marker([lat, lng], {
        icon: createJobPinIcon(job.company || job.title)
      }).addTo(map);

      // Nếu có vị trí của người lao động, vẽ thêm điểm và đường nối
      if (workerCoords?.lat && workerCoords?.lng) {
        const workerMarker = L.circleMarker([workerCoords.lat, workerCoords.lng], {
          radius: 7,
          fillColor: '#3b82f6',
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9
        }).addTo(map);
        workerMarker.bindTooltip('Vị trí của bạn', { permanent: true, direction: 'top' });

        // Đường nối nét đứt
        L.polyline(
          [
            [workerCoords.lat, workerCoords.lng],
            [lat, lng]
          ],
          { color: '#0f766e', weight: 2.5, dashArray: '6, 6', opacity: 0.8 }
        ).addTo(map);

        // Fit bounds
        const group = L.featureGroup([
          L.marker([lat, lng]),
          L.marker([workerCoords.lat, workerCoords.lng])
        ]);
        map.fitBounds(group.getBounds().pad(0.2));
      }

      L.control.zoom({ position: 'bottomright' }).addTo(map);
      mapInstanceRef.current = map;

      // Fix render trong Modal: Gọi invalidateSize sau khi modal đã bung hoạt ảnh
      const t1 = setTimeout(() => { map.invalidateSize(); }, 150);
      const t2 = setTimeout(() => { map.invalidateSize(); }, 400);
      const t3 = setTimeout(() => { map.invalidateSize(); }, 800);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }
      };
    } else {
      mapInstanceRef.current.invalidateSize();
    }
  }, [lat, lng, workerCoords, previewMode]);

  const mapQuery = job.location ? encodeURIComponent(job.location) : `${lat},${lng}`;
  const googleMapsUrl = buildGoogleMapsUrl(lat, lng, job.location);
  const directionsUrl = buildDirectionsUrl(lat, lng, workerCoords?.lat, workerCoords?.lng, job.location);
  const googleEmbedUrl = `https://maps.google.com/maps?q=${mapQuery}&hl=vi&z=17&output=embed`;

  return (
    <div
      style={{
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid #e2e8f0',
        background: '#fff',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        marginTop: 10
      }}
    >
      {/* Thanh tab chọn kiểu xem bản đồ */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '6px 12px',
        background: '#f8fafc',
        borderBottom: '1px solid #e2e8f0',
        fontSize: 11
      }}>
        <span style={{ fontWeight: 600, color: '#475569' }}>🌐 Bản đồ Google Maps trực tiếp</span>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            onClick={() => setPreviewMode('google')}
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              border: 'none',
              background: previewMode === 'google' ? '#0f766e' : 'transparent',
              color: previewMode === 'google' ? '#fff' : '#64748b',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: 11
            }}
          >
            Google Maps
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('leaflet')}
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              border: 'none',
              background: previewMode === 'leaflet' ? '#0f766e' : 'transparent',
              color: previewMode === 'leaflet' ? '#fff' : '#64748b',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: 11
            }}
          >
            Đường phố
          </button>
        </div>
      </div>

      {/* Khung bản đồ */}
      {previewMode === 'leaflet' ? (
        <div
          ref={mapContainerRef}
          style={{
            height: 190,
            width: '100%',
            background: '#f1f5f9'
          }}
        />
      ) : (
        <iframe
          title="Google Map Preview"
          src={googleEmbedUrl}
          style={{
            width: '100%',
            height: 190,
            border: 'none',
            display: 'block'
          }}
          loading="lazy"
        />
      )}

      {/* Thông tin địa chỉ & khoảng cách */}
      <div style={{ padding: '12px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ color: '#ef4444', fontSize: 16 }}>📍</span>
              <b style={{ fontSize: 13, color: '#0f172a' }}>{job.location}</b>
            </div>

            {distance > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, marginLeft: 22 }}>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: distance <= 3 ? '#15803d' : distance <= 8 ? '#0369a1' : '#b45309',
                    background: distance <= 3 ? '#dcfce7' : distance <= 8 ? '#e0f2fe' : '#fef3c7',
                    padding: '2px 8px',
                    borderRadius: 10
                  }}
                >
                  Cách bạn: {distance} km
                </span>
                <span style={{ fontSize: 11, color: '#64748b' }}>
                  (~{Math.max(3, Math.round(distance * 2.5))} phút đi xe máy)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* NÚT CHỈ ĐƯỜNG ĐẾN NƠI LÀM VIỆC (GIAI ĐOẠN 5) & XEM TRÊN GOOGLE MAPS (GIAI ĐOẠN 3) */}
        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="primaryBtn"
            style={{
              flex: 1,
              padding: '9px 14px',
              fontSize: 12,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              textDecoration: 'none',
              borderRadius: 8,
              boxShadow: '0 2px 6px rgba(15, 118, 110, 0.2)'
            }}
          >
            <Icon name="map" size={15} />
            <span>🗺️ Chỉ đường trên Google Maps</span>
          </a>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="outlineBtn"
            style={{
              padding: '9px 12px',
              fontSize: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              textDecoration: 'none',
              borderRadius: 8,
              background: '#f8fafc',
              borderColor: '#cbd5e1',
              color: '#334155',
              whiteSpace: 'nowrap'
            }}
          >
            <span>Mở vị trí</span>
            <span style={{ fontSize: 13 }}>↗</span>
          </a>
        </div>
      </div>
    </div>
  );
}
