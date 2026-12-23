import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  createJobMarkerIcon,
  createWorkerMarkerIcon,
  ESRI_TILE_URL,
  ESRI_ATTRIBUTION,
  OSM_VIETNAM_CENTER,
  OSM_HANOI_CENTER,
  OSM_HCMC_CENTER,
  DEFAULT_CENTER,
  VIETNAM_MAP_BOUNDS,
  toSafeCoords
} from './LeafletFix';
import { formatMoney } from '../../services/api';
import Icon from '../Icon';

/**
 * Tự động tính toán lại kích thước bản đồ khi mount
 */
function MapResizer() {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    const t1 = setTimeout(() => map.invalidateSize(), 150);
    const t2 = setTimeout(() => map.invalidateSize(), 400);
    const t3 = setTimeout(() => map.invalidateSize(), 800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [map]);
  return null;
}

/**
 * Điều khiển bản đồ: FlyTo hoặc FitBounds
 */
function MapController({ center, zoom, bounds }) {
  const map = useMap();

  useEffect(() => {
    if (bounds && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    } else if (center) {
      map.setView([center.lat, center.lng], zoom || 14);
    }
  }, [map, center, zoom, bounds]);

  return null;
}

/**
 * JobMap: Bản đồ tương tác hiển thị việc làm ngắn hạn cho Người lao động
 * 
 * @param {Array} jobs - Danh sách công việc đã qua bộ lọc
 * @param {object} workerCoords - Tọa độ của người lao động ({ lat, lng })
 * @param {string} workerAddress - Tên địa chỉ của người lao động
 * @param {number} maxDistance - Bán kính lọc hiện tại (km)
 * @param {function} onSelectJob - Mở modal xem chi tiết công việc
 * @param {function} onUseGPS - Lấy GPS hiện tại
 * @param {boolean} isLocating - Trạng thái đang lấy GPS
 * @param {number} height - Chiều cao bản đồ (px)
 */
export default function JobMap({
  jobs = [],
  workerCoords = DEFAULT_CENTER,
  workerAddress = '',
  maxDistance = 100,
  onSelectJob,
  onUseGPS,
  isLocating = false,
  height = 540
}) {
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [mapCenter, setMapCenter] = useState(workerCoords);
  const [mapZoom, setMapZoom] = useState(14);
  const [fitBounds, setFitBounds] = useState(null);

  // Lọc các công việc có tọa độ hợp lệ
  const validJobs = useMemo(() => {
    return jobs.filter(
      (j) => j && j.latitude && j.longitude && !isNaN(Number(j.latitude)) && !isNaN(Number(j.longitude))
    );
  }, [jobs]);

  const jobsWithoutCoordsCount = jobs.length - validJobs.length;

  // Tính toán bounds bao quát toàn bộ việc và vị trí người dùng
  const handleFitAll = useCallback(() => {
    const points = [];
    if (workerCoords?.lat && workerCoords?.lng) {
      points.push([workerCoords.lat, workerCoords.lng]);
    }
    validJobs.forEach((j) => {
      points.push([Number(j.latitude), Number(j.longitude)]);
    });

    if (points.length > 0) {
      setFitBounds(L.latLngBounds(points));
    }
  }, [workerCoords, validJobs]);

  const handleCenterWorker = useCallback(() => {
    if (workerCoords?.lat && workerCoords?.lng) {
      setFitBounds(null);
      setMapCenter({ lat: workerCoords.lat, lng: workerCoords.lng });
      setMapZoom(15);
    }
  }, [workerCoords]);

  const safeWorker = toSafeCoords(workerCoords?.lat, workerCoords?.lng);

  return (
    <div
      style={{
        position: 'relative',
        height: `${height}px`,
        minHeight: `${height}px`,
        width: '100%',
        borderRadius: 14,
        overflow: 'hidden',
        border: '1.5px solid #cbd5e1',
        boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
        background: '#f1f5f9'
      }}
    >
      <MapContainer
        center={[safeWorker.lat, safeWorker.lng]}
        zoom={14}
        minZoom={5}
        maxZoom={18}
        maxBounds={VIETNAM_MAP_BOUNDS}
        maxBoundsViscosity={1.0}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%', minHeight: `${height}px` }}
      >
        <TileLayer
          attribution={ESRI_ATTRIBUTION}
          url={ESRI_TILE_URL}
          maxZoom={19}
        />

        <MapResizer />
        <MapController center={mapCenter} zoom={mapZoom} bounds={fitBounds} />

        {/* Vòng tròn hiển thị bán kính lọc nếu <= 20 km */}
        {workerCoords?.lat && workerCoords?.lng && maxDistance && maxDistance <= 20 && (
          <Circle
            center={[workerCoords.lat, workerCoords.lng]}
            radius={maxDistance * 1000}
            pathOptions={{
              color: '#0f766e',
              fillColor: '#0f766e',
              fillOpacity: 0.08,
              weight: 1.5,
              dashArray: '4, 6'
            }}
          />
        )}

        {/* Marker vị trí Người lao động */}
        {workerCoords?.lat && workerCoords?.lng && (
          <Marker
            position={[workerCoords.lat, workerCoords.lng]}
            icon={createWorkerMarkerIcon('Vị trí của bạn')}
          >
            <Popup>
              <div style={{ padding: 4, fontSize: 12.5 }}>
                <b style={{ color: '#2563eb' }}>📍 Vị trí tham chiếu của bạn</b>
                <div style={{ color: '#334155', marginTop: 2 }}>{workerAddress}</div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  Hệ thống đang tính khoảng cách và bán kính xung quanh điểm này.
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Danh sách Marker các công việc */}
        {validJobs.map((job) => {
          const lat = Number(job.latitude);
          const lng = Number(job.longitude);
          const isSelected = selectedJobId === job.id;
          const payLabel = job.pay ? formatMoney(job.pay) : (job.title || 'Việc làm');

          return (
            <Marker
              key={job.id}
              position={[lat, lng]}
              icon={createJobMarkerIcon(payLabel, isSelected)}
              eventHandlers={{
                click: () => setSelectedJobId(job.id)
              }}
            >
              <Popup minWidth={240}>
                <div style={{ padding: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <span
                      style={{
                        background: '#f0fdf4',
                        color: '#166534',
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 4
                      }}
                    >
                      {job.type || 'Thời vụ'}
                    </span>
                    {job.urgent && (
                      <span
                        style={{
                          background: '#fef2f2',
                          color: '#dc2626',
                          fontSize: 10.5,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 4
                        }}
                      >
                        Cần gấp
                      </span>
                    )}
                    {job.distance > 0 && (
                      <span
                        style={{
                          background: '#ecfdf5',
                          color: '#0f766e',
                          fontSize: 10.5,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 4,
                          marginLeft: 'auto'
                        }}
                      >
                        ~{job.distance} km
                      </span>
                    )}
                  </div>

                  <b style={{ fontSize: 13.5, color: '#0f172a', display: 'block', lineHeight: 1.3 }}>
                    {job.title}
                  </b>

                  <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>
                    🏢 {job.company || 'Nhà tuyển dụng'}
                  </div>

                  <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                    📍 {job.location}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 8,
                      paddingTop: 8,
                      borderTop: '1px solid #e2e8f0'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 10, color: '#64748b' }}>Thu nhập:</div>
                      <b style={{ fontSize: 13, color: '#0f766e' }}>{formatMoney(job.pay)}/ca</b>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectJob && onSelectJob(job)}
                      style={{
                        background: '#0f766e',
                        color: '#ffffff',
                        border: 'none',
                        padding: '6px 12px',
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(15, 118, 110, 0.3)'
                      }}
                    >
                      Xem việc →
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Thanh công cụ nổi trên đầu bản đồ */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          gap: 6
        }}
      >
        <button
          type="button"
          onClick={handleCenterWorker}
          style={{
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: 8,
            padding: '7px 12px',
            fontSize: 12,
            fontWeight: 600,
            color: '#2563eb',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
          }}
          title="Di chuyển đến vị trí của bạn"
        >
          <Icon name="crosshair" size={14} />
          <span>Vị trí của tôi</span>
        </button>

        {/* Nút xem toàn cảnh Việt Nam (lat: 16, lon: 106, zoom: 6 theo chuẩn Wiki OSM) */}
        <button
          type="button"
          onClick={() => {
            setFitBounds(null);
            setMapCenter(OSM_VIETNAM_CENTER);
            setMapZoom(6);
          }}
          style={{
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: 8,
            padding: '7px 12px',
            fontSize: 12,
            fontWeight: 700,
            color: '#0f766e',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
          }}
          title="Xem toàn cảnh bản đồ Việt Nam (OSM: lat=16, lon=106, zoom=6)"
        >
          <span>🇻🇳</span>
          <span>Bản đồ Việt Nam</span>
        </button>

        <button
          type="button"
          onClick={handleFitAll}
          style={{
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: 8,
            padding: '7px 12px',
            fontSize: 12,
            fontWeight: 500,
            color: '#334155',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
          }}
          title="Thu phóng xem toàn bộ việc làm đang có"
        >
          <span>🔍</span>
          <span>Xem tất cả ({validJobs.length})</span>
        </button>
      </div>

      {/* Thẻ thống kê góc dưới bên trái */}
      <div
        style={{
          position: 'absolute',
          bottom: 12,
          left: 12,
          zIndex: 1000,
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(4px)',
          border: '1px solid #cbd5e1',
          borderRadius: 8,
          padding: '6px 12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          fontSize: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}
      >
        <span>
          Đang hiển thị <b>{validJobs.length}</b> việc làm trên bản đồ
        </span>
        {jobsWithoutCoordsCount > 0 && (
          <span style={{ color: '#d97706', fontSize: 11 }}>
            ({jobsWithoutCoordsCount} việc chưa có GPS)
          </span>
        )}
      </div>
    </div>
  );
}
