import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  createJobMarkerIcon,
  createWorkerMarkerIcon,
  ESRI_TILE_URL,
  ESRI_ATTRIBUTION,
  DEFAULT_CENTER,
  VIETNAM_MAP_BOUNDS,
  toSafeCoords
} from './LeafletFix';

/**
 * Tự động tính toán lại kích thước bản đồ khi mount (cần thiết khi trong Modal / tab ẩn)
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
 * Căn giữa bản đồ khi tọa độ thay đổi
 */
function MapRecenter({ lat, lng, zoom = 15 }) {
  const map = useMap();
  useEffect(() => {
    if (lat && lng && !isNaN(lat) && !isNaN(lng)) {
      map.setView([lat, lng], zoom, { animate: false });
    }
  }, [map, lat, lng, zoom]);
  return null;
}

/**
 * Tự động fit bounds khi có cả nơi làm việc và vị trí người lao động
 */
function MapFitBounds({ points = [] }) {
  const map = useMap();
  useEffect(() => {
    const valid = points.filter((p) => p && p.lat && p.lng && !isNaN(p.lat) && !isNaN(p.lng));
    if (valid.length >= 2) {
      try {
        const bounds = L.latLngBounds(valid.map((p) => [p.lat, p.lng]));
        map.fitBounds(bounds, { padding: [35, 35], maxZoom: 16 });
      } catch (err) {
        console.warn('MapFitBounds error:', err);
      }
    }
  }, [map, points]);
  return null;
}

/**
 * MapView: Component hiển thị vị trí nơi làm việc kèm thông tin chỉ đường
 */
export default function MapView({
  job = {},
  workerCoords = null,
  height = 240,
  showDirections = true,
  className = ''
}) {
  const jobSafe = toSafeCoords(job.latitude, job.longitude);
  const workerSafe = workerCoords ? toSafeCoords(workerCoords.lat, workerCoords.lng) : { isValid: false };

  const hasJobCoords = jobSafe.isValid;
  const hasWorkerCoords = workerSafe.isValid;

  const jobLat = jobSafe.lat;
  const jobLng = jobSafe.lng;
  const workerLat = workerSafe.lat;
  const workerLng = workerSafe.lng;

  const jobMarkerIcon = useMemo(() => {
    return createJobMarkerIcon(job.company || job.title || 'Nơi làm việc');
  }, [job.company, job.title]);

  const workerMarkerIcon = useMemo(() => {
    return createWorkerMarkerIcon('Vị trí của bạn');
  }, []);

  const gmapsDirectionsUrl = useMemo(() => {
    if (!hasJobCoords) {
      return job.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.location)}` : '';
    }
    if (hasWorkerCoords) {
      return `https://www.google.com/maps/dir/?api=1&origin=${workerLat},${workerLng}&destination=${jobLat},${jobLng}&travelmode=driving`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${jobLat},${jobLng}`;
  }, [hasJobCoords, hasWorkerCoords, jobLat, jobLng, workerLat, workerLng, job.location]);

  return (
    <div
      className={`viecgan-map-view ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid #cbd5e1',
        background: '#f8fafc',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        width: '100%'
      }}
    >
      {/* Khung bản đồ Leaflet */}
      <div style={{ position: 'relative', height: `${height}px`, minHeight: `${height}px`, width: '100%', background: '#f1f5f9' }}>
        <MapContainer
          center={[jobLat, jobLng]}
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
          <MapRecenter lat={jobLat} lng={jobLng} zoom={15} />

          {hasJobCoords && hasWorkerCoords && (
            <MapFitBounds
              points={[
                { lat: jobLat, lng: jobLng },
                { lat: workerLat, lng: workerLng }
              ]}
            />
          )}

          {/* Marker Nơi làm việc */}
          {hasJobCoords && (
            <Marker position={[jobLat, jobLng]} icon={jobMarkerIcon}>
              <Popup>
                <div style={{ padding: 4 }}>
                  <b style={{ color: '#0f766e', fontSize: 13 }}>{job.title || 'Địa điểm làm việc'}</b>
                  {job.company && <div style={{ fontSize: 12, color: '#334155' }}>🏢 {job.company}</div>}
                  {job.location && <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>📍 {job.location}</div>}
                  {job.distance > 0 && (
                    <div style={{ fontSize: 11.5, color: '#166534', fontWeight: 600, marginTop: 4 }}>
                      🚗 Khoảng cách: ~{job.distance} km
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          )}

          {/* Marker Người lao động */}
          {hasWorkerCoords && (
            <Marker position={[workerLat, workerLng]} icon={workerMarkerIcon}>
              <Popup>
                <div style={{ padding: 2, fontSize: 12 }}>
                  <b style={{ color: '#2563eb' }}>Vị trí của bạn</b>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Đường nối nét đứt */}
          {hasJobCoords && hasWorkerCoords && (
            <Polyline
              positions={[
                [workerLat, workerLng],
                [jobLat, jobLng]
              ]}
              color="#0f766e"
              dashArray="6, 8"
              weight={3}
              opacity={0.8}
            />
          )}
        </MapContainer>

        {/* Thông báo nếu chưa có tọa độ */}
        {!hasJobCoords && (
          <div
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
              right: 10,
              zIndex: 1000,
              background: 'rgba(255, 255, 255, 0.95)',
              padding: '6px 12px',
              borderRadius: 8,
              fontSize: 12,
              color: '#d97706',
              border: '1px solid #fde68a',
              boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
            }}
          >
            ⚠️ Tin đăng này chưa có tọa độ GPS chi tiết. Vị trí hiển thị là khu vực tham chiếu.
          </div>
        )}
      </div>

      {/* Thanh chân trang: Địa chỉ & Các nút chỉ đường ngoài */}
      {showDirections && (
        <div
          style={{
            padding: '10px 14px',
            background: '#ffffff',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>ĐỊA CHỈ LÀM VIỆC:</div>
            <div
              style={{
                fontSize: 13,
                color: '#0f172a',
                fontWeight: 600,
                marginTop: 2,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
              title={job.location || 'Chưa có địa chỉ cụ thể'}
            >
              📍 {job.location || 'Địa chỉ đang cập nhật'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {gmapsDirectionsUrl && (
              <a
                href={gmapsDirectionsUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 14px',
                  borderRadius: 8,
                  background: '#2563eb',
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  textDecoration: 'none',
                  boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)',
                  whiteSpace: 'nowrap'
                }}
                title="Mở chỉ đường bằng Google Maps trên ứng dụng hoặc trình duyệt"
              >
                <span>🧭 Chỉ đường Google Maps</span>
                <span style={{ fontSize: 11 }}>↗</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
