import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, toJob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import { JobCard, JobRow } from '../../components/JobCard';
import JobModal from '../../components/JobModal';
import { EmployerReviewsModal } from '../../components/Modals';
import Pagination from '../../components/Pagination';

import MapLocationPicker from '../../components/MapLocationPicker';
import LocationPicker from '../../components/map/LocationPicker';
import JobMap from '../../components/map/JobMap';
import AdvancedJobFilter, {
  DEFAULT_FILTERS,
  applyJobFilters,
  countActiveFilters
} from '../../components/AdvancedJobFilter';
import SidebarJobFilter from '../../components/SidebarJobFilter';

export default function WorkerJobs() {
  const { user, notify, categories, locations } = useAuth();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  // Vị trí người lao động để tính khoảng cách (Mặc định 54 Triều Khúc, Thanh Xuân)
  const [workerAddress, setWorkerAddress] = useState(
    user?.address || '54 Phố Triều Khúc, Phường Thanh Xuân Nam, Quận Thanh Xuân, Hà Nội'
  );
  const [workerCoords, setWorkerCoords] = useState({
    lat: 20.985651,
    lng: 105.797204
  });
  const [isLocating, setIsLocating] = useState(false);
  const [isChangingLocation, setIsChangingLocation] = useState(false);
  const [tempAddress, setTempAddress] = useState(
    user?.address || '54 Phố Triều Khúc, Phường Thanh Xuân Nam, Quận Thanh Xuân, Hà Nội'
  );
  const [tempCoords, setTempCoords] = useState({
    lat: 20.985651,
    lng: 105.797204
  });

  // Filters - Bộ lọc nâng cao hợp nhất
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'map'

  // Modals & Selection
  const [selectedJob, setSelectedJob] = useState(null);
  const [selectedEmployerForReviews, setSelectedEmployerForReviews] = useState(null);

  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('viecgan_favs') || '[]');
    } catch {
      return [];
    }
  });

  const [applied, setApplied] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('viecgan_applied') || '[]');
    } catch {
      return [];
    }
  });

  const [myApplications, setMyApplications] = useState([]);

  const loadMyApps = useCallback(async () => {
    try {
      const d = await api('/me/applications');
      const apps = d.applications || [];
      setMyApplications(apps);
      const appliedIds = apps.map((a) => a.job_id);
      setApplied(appliedIds);
      localStorage.setItem('viecgan_applied', JSON.stringify(appliedIds));
    } catch {
      // Bỏ qua nếu lỗi
    }
  }, []);

  const loadJobs = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (workerCoords?.lat && workerCoords?.lng) {
        params.set('lat', workerCoords.lat);
        params.set('lng', workerCoords.lng);
      }
      params.set('sortBy', filters.sortBy || 'nearest');

      const res = await api('/jobs?' + params.toString());
      setJobs((res.jobs || []).map(toJob));
    } catch (e) {
      setError(e.message || 'Không thể tải danh sách việc làm.');
      setJobs([]);
    } finally {
      setBusy(false);
    }
  }, [workerCoords, filters.sortBy]);

  useEffect(() => {
    loadJobs();
    loadMyApps();
  }, [loadJobs, loadMyApps]);

  // Lấy vị trí GPS hiện tại của người lao động (Giới hạn 12 quận nội thành Hà Nội)
  const handleUseCurrentGPS = () => {
    if (!navigator.geolocation) {
      notify?.('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }

    setIsLocating(true);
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

          setWorkerCoords({ lat: finalLat, lng: finalLng });
          setWorkerAddress(display);

          const isClamped = rawLat < 20.9300 || rawLat > 21.1200 || rawLng < 105.7000 || rawLng > 105.9400;
          if (isClamped) {
            notify?.(`Đã định vị (Tối ưu về 12 quận nội thành Hà Nội): ${display}`);
          } else {
            notify?.(`Đã định vị thành công vị trí của bạn: ${display}`);
          }
        } catch {
          setWorkerCoords({ lat: rawLat, lng: rawLng });
          setWorkerAddress(`Tọa độ: ${rawLat}, ${rawLng}`);
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        console.warn('GPS error:', err);
        let errorMsg = 'Không thể lấy vị trí GPS hiện tại. ';
        if (err.code === 1) {
          errorMsg += 'Vui lòng nhấn vào biểu tượng ổ khóa/vị trí trên thanh địa chỉ trình duyệt để Bật quyền truy cập Vị trí.';
        } else if (err.code === 2) {
          errorMsg += 'Không xác định được mạng hoặc tín hiệu định vị.';
        } else {
          errorMsg += 'Định vị quá thời gian chờ.';
        }
        notify?.(errorMsg);
        setIsLocating(false);
      },
      { timeout: 10000, enableHighAccuracy: true, maximumAge: 60000 }
    );
  };

  // Nút hành động nhanh: "Việc gần tôi" (Lấy GPS + Lọc gần nhất trong 5km)
  const handleFindNearbyJobs = () => {
    setFilters((p) => ({ ...p, sortBy: 'nearest', maxDistance: 5 }));
    handleUseCurrentGPS();
    notify?.('Đang định vị và lọc các việc làm trong bán kính 5 km gần bạn nhất...');
  };

  const toggleFav = useCallback((id) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('viecgan_favs', JSON.stringify(next));
      return next;
    });
  }, []);

  const activeJob = useMemo(() => {
    return myApplications.find((a) => a.status === 'accepted');
  }, [myApplications]);

  const handleApply = async () => {
    if (!selectedJob) return;
    if (activeJob) {
      notify(`Bạn đang có ca làm "${activeJob.title}" chưa hoàn thành. Vui lòng hoàn thành công việc hiện tại trước khi nhận việc khác.`);
      return;
    }
    try {
      await api(`/jobs/${selectedJob.id}/apply`, { method: 'POST' });
      setApplied((prev) => {
        const next = [...new Set([...prev, selectedJob.id])];
        localStorage.setItem('viecgan_applied', JSON.stringify(next));
        return next;
      });
      notify(`Đã nộp đơn ứng tuyển thành công cho việc "${selectedJob.title}".`);
      setSelectedJob(null);
      loadMyApps();
    } catch (e) {
      notify(e.message || 'Nộp đơn thất bại.');
    }
  };

  const filtered = useMemo(() => {
    return applyJobFilters(jobs, filters);
  }, [jobs, filters]);

  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 12; // 1 dòng 3 việc x 4 dòng = 12 việc / trang

  useEffect(() => {
    setCurrentPage(1);
  }, [filters, filtered.length]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE) || 1;
  const paginatedJobs = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filtered, currentPage]);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      const el = document.getElementById('worker-jobs-results');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const isVerified = user?.verification_status === 'approved' || user?.is_verified;

  return (
    <div className="container page" style={{ paddingTop: 20 }}>
      {/* Dải nhắc CCCD nếu chưa xác thực */}
      {!isVerified && (
        <div
          style={{
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: 12,
            padding: '12px 18px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 20 }}>🪪</span>
            <div>
              <b style={{ color: '#92400e', fontSize: 14 }}>
                {user?.verification_status === 'pending'
                  ? 'CCCD của bạn đang chờ Quản trị viên phê duyệt'
                  : 'Tài khoản chưa xác thực Căn cước công dân'}
              </b>
              <div style={{ color: '#b45309', fontSize: 13, marginTop: 2 }}>
                {user?.verification_status === 'pending'
                  ? 'Bạn sẽ nhận được thông báo ngay khi hồ sơ được duyệt.'
                  : 'Xác thực ngay để tạo uy tín với nhà tuyển dụng và ứng tuyển không giới hạn.'}
              </div>
            </div>
          </div>
          {user?.verification_status !== 'pending' && (
            <Link
              to="/worker/profile"
              className="primaryBtn"
              style={{ padding: '8px 14px', fontSize: 13, textDecoration: 'none' }}
            >
              Xác thực ngay
            </Link>
          )}
        </div>
      )}

      {/* Banner nhắc nhở ca làm việc đang thực hiện */}
      {activeJob && (
        <div
          style={{
            background: '#ecfdf5',
            border: '1px solid #10b981',
            borderRadius: 12,
            padding: '14px 18px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 22 }}>⏳</span>
            <div>
              <b style={{ color: '#065f46', fontSize: 14 }}>
                Bạn đang nhận ca làm: "{activeJob.title}" ({activeJob.company || 'Đang thực hiện'})
              </b>
              <div style={{ color: '#047857', fontSize: 13, marginTop: 2 }}>
                Sau khi làm xong và được Nhà tuyển dụng xác nhận <b>"Hoàn thành ca"</b>, bạn mới có thể nhận thêm việc khác nhằm tránh quá tải.
              </div>
            </div>
          </div>
          <Link
            to="/worker/applications"
            className="outlineBtn"
            style={{ padding: '7px 12px', fontSize: 12, borderColor: '#10b981', color: '#047857', textDecoration: 'none' }}
          >
            Xem đơn của tôi →
          </Link>
        </div>
      )}

      {/* THANH ĐỊNH VỊ VỊ TRÍ NGƯỜI LAO ĐỘNG (GIAI ĐOẠN 4) */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 14,
          padding: '14px 18px',
          margin: '16px 0 20px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 260 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '50%',
                background: '#ecfdf5',
                color: '#0f766e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18
              }}
            >
              📍
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                VỊ TRÍ THAM CHIẾU CỦA BẠN (DÙNG ĐỂ TÍNH KHOẢNG CÁCH ĐẾN NƠI LÀM)
              </div>
              <b style={{ fontSize: 14, color: '#0f172a' }}>{workerAddress}</b>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="outlineBtn"
              onClick={handleUseCurrentGPS}
              disabled={isLocating}
              style={{ padding: '7px 12px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}
            >
              <Icon name="crosshair" size={14} />
              <span>{isLocating ? 'Đang lấy GPS...' : 'Dùng GPS của tôi'}</span>
            </button>

            <button
              type="button"
              className="primaryBtn"
              onClick={() => {
                if (!isChangingLocation) {
                  setTempAddress(workerAddress);
                  setTempCoords(workerCoords);
                  setIsChangingLocation(true);
                } else {
                  setIsChangingLocation(false);
                }
              }}
              style={{ padding: '7px 14px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}
            >
              <span>{isChangingLocation ? 'Đóng bản đồ' : 'Đổi vị trí khác'}</span>
            </button>
          </div>
        </div>

        {/* Khung bản đồ chọn vị trí khi bấm đổi */}
        {isChangingLocation && (
          <div
            style={{
              paddingTop: 14,
              marginTop: 6,
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              gap: 10
            }}
          >
            <div
              style={{
                fontSize: 12.5,
                color: '#334155',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
                background: '#f8fafc',
                padding: '8px 12px',
                borderRadius: 8,
                border: '1px solid #e2e8f0'
              }}
            >
              <span>
                💡 <b>Hướng dẫn:</b> Bạn hãy gõ địa chỉ vào ô tìm kiếm, chọn gợi ý hoặc <b>bấm / kéo ghim đỏ</b> trên bản đồ OpenStreetMap đến vị trí bạn đang ở.
              </span>
              <span style={{ fontSize: 11.5, color: '#0f766e', fontWeight: 600 }}>
                Khu vực Việt Nam
              </span>
            </div>

            <LocationPicker
              value={tempAddress}
              latitude={tempCoords.lat}
              longitude={tempCoords.lng}
              placeholder="Gõ số nhà, ngõ ngách, tên đường (VD: 54 Triều Khúc, 165 Cầu Giấy, Tây Sơn...)..."
              onChange={(newAddr, geo) => {
                setTempAddress(newAddr);
                if (geo?.latitude && geo?.longitude) {
                  setTempCoords({ lat: geo.latitude, lng: geo.longitude });
                }
              }}
            />

            {/* Thanh xác nhận vị trí đã chọn */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                padding: '10px 14px',
                borderRadius: 10,
                marginTop: 4
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 200, flex: 1 }}>
                <span style={{ fontSize: 18 }}>📍</span>
                <div>
                  <div style={{ fontSize: 11, color: '#166534', fontWeight: 600 }}>
                    VỊ TRÍ ĐANG CHỌN (BẤM ÁP DỤNG ĐỂ TÍNH LẠI KHOẢNG CÁCH VIỆC LÀM):
                  </div>
                  <b style={{ fontSize: 13, color: '#0f172a' }}>{tempAddress || 'Chưa chọn vị trí'}</b>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="outlineBtn"
                  onClick={() => setIsChangingLocation(false)}
                  style={{ padding: '8px 14px', fontSize: 12.5 }}
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  className="primaryBtn"
                  onClick={() => {
                    setWorkerAddress(tempAddress);
                    setWorkerCoords(tempCoords);
                    setIsChangingLocation(false);
                    notify?.(`Đã cập nhật vị trí tính khoảng cách: ${tempAddress}`);
                  }}
                  style={{
                    padding: '8px 18px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    background: '#0f766e',
                    boxShadow: '0 3px 10px rgba(15, 118, 110, 0.25)'
                  }}
                >
                  ✓ Áp dụng vị trí này
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Header */}
      {/* Header */}
      <div className="pageTitle">
        <div>
          <div className="eyebrow small">KHU VỰC NGƯỜI LAO ĐỘNG</div>
          <h1>Việc làm ngắn hạn phù hợp</h1>
          <p>Tìm ca làm việc gần bạn, thu nhập rõ ràng, nhận việc ngay trong ngày.</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="searchBar" style={{ margin: '16px 0 12px' }}>
        <div className="searchField">
          <Icon name="search" size={16} />
          <input
            placeholder="Tên công việc, quán ăn, cửa hàng..."
            value={filters.query}
            onChange={(e) => setFilters((p) => ({ ...p, query: e.target.value }))}
          />
        </div>
        <select
          value={filters.area}
          onChange={(e) => setFilters((p) => ({ ...p, area: e.target.value }))}
        >
          <option value="Tất cả khu vực">Tất cả khu vực</option>
          {locations.map((loc) => (
            <option key={loc.id} value={loc.name}>
              {loc.name}
            </option>
          ))}
        </select>
        <select
          value={filters.type}
          onChange={(e) => setFilters((p) => ({ ...p, type: e.target.value }))}
        >
          <option value="Tất cả loại việc">Tất cả loại việc</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={filters.sortBy}
          onChange={(e) => setFilters((p) => ({ ...p, sortBy: e.target.value }))}
        >
          <option value="nearest">Gần tôi nhất</option>
          <option value="pay_desc">Lương cao nhất</option>
          <option value="urgent">Cần gấp trước</option>
          <option value="newest">Mới nhất</option>
        </select>
        <button
          type="button"
          onClick={() => setIsFilterOpen(!isFilterOpen)}
          style={{
            padding: '8px 14px',
            borderRadius: 8,
            border: isFilterOpen ? '1.5px solid var(--brand, #0f766e)' : '1px solid #cbd5e1',
            background: isFilterOpen ? '#f0fdfa' : '#ffffff',
            color: isFilterOpen ? 'var(--brand, #0f766e)' : '#334155',
            fontWeight: 600,
            fontSize: 13,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            transition: 'all 0.15s ease'
          }}
        >
          <Icon name="sliders" size={15} />
          <span>Bộ lọc</span>
          {countActiveFilters(filters) > 0 && (
            <span
              style={{
                background: 'var(--brand, #0f766e)',
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 700,
                borderRadius: '50%',
                width: 18,
                height: 18,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: 2
              }}
            >
              {countActiveFilters(filters)}
            </span>
          )}
        </button>
      </div>

      {/* CÁC CHIP LỌC KHOẢNG CÁCH NHANH & NÚT VIỆC GẦN TÔI */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          marginBottom: 16,
          overflowX: 'auto',
          paddingBottom: 4
        }}
      >
        <button
          type="button"
          onClick={handleFindNearbyJobs}
          disabled={isLocating}
          style={{
            fontSize: 12,
            padding: '6px 14px',
            borderRadius: 16,
            background: '#047857',
            color: '#ffffff',
            border: 'none',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            boxShadow: '0 2px 6px rgba(4, 120, 87, 0.3)'
          }}
          title="Tự động lấy vị trí GPS và lọc việc làm gần bạn nhất trong bán kính 5 km"
        >
          <span>🎯</span>
          <span>{isLocating ? 'Đang định vị...' : 'Việc gần tôi'}</span>
        </button>

        <span style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap', fontWeight: 600, marginLeft: 4 }}>
          Bán kính:
        </span>
        {[
          { value: 100, label: 'Tất cả khoảng cách' },
          { value: 1, label: '≤ 1 km (Đi bộ)' },
          { value: 3, label: '≤ 3 km (Rất gần)' },
          { value: 5, label: '≤ 5 km (Dưới 10p)' },
          { value: 10, label: '≤ 10 km (Nội thành)' },
          { value: 20, label: '≤ 20 km (Mở rộng)' }
        ].map((chip) => {
          const isSelected = filters.maxDistance === chip.value;
          return (
            <button
              key={chip.value}
              type="button"
              onClick={() => setFilters((p) => ({ ...p, maxDistance: chip.value }))}
              style={{
                fontSize: 12,
                padding: '5px 12px',
                borderRadius: 16,
                background: isSelected ? 'var(--brand, #0f766e)' : '#ffffff',
                color: isSelected ? '#ffffff' : '#334155',
                border: isSelected ? '1px solid var(--brand, #0f766e)' : '1px solid #cbd5e1',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                fontWeight: isSelected ? 600 : 400,
                transition: 'all 0.15s ease'
              }}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* KHUNG CONTENT CHIA 2 CỘT: BỘ LỌC NÂNG CAO BÊN TRÁI & KẾT QUẢ VIỆC LÀM BÊN PHẢI */}
      <div className="contentSplit" style={{ marginTop: 20 }}>
        {/* CỘT LỌC NÂNG CAO BÊN TRÁI CỐ ĐỊNH, DỄ DÙNG */}
        <SidebarJobFilter
          filters={filters}
          setFilters={setFilters}
          categories={categories}
          locations={locations}
          totalResults={filtered.length}
          onReset={() => setFilters(DEFAULT_FILTERS)}
        />

        {/* Cột danh sách việc làm bên phải - Lưới hình chữ nhật 4 việc/dòng (4 dòng = 16 việc/trang) */}
        <div className="results" id="worker-jobs-results">
          <div className="resultTop" style={{ flexWrap: 'wrap', gap: 10 }}>
            <span>Tìm thấy <b>{filtered.length}</b> việc làm phù hợp {viewMode === 'list' && `(Trang ${currentPage}/${totalPages})`}</span>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={filters.verifiedOnly}
                  onChange={(e) => setFilters((p) => ({ ...p, verifiedOnly: e.target.checked }))}
                />
                Chỉ xem NTD đã xác thực
              </label>

              {/* BỘ CHUYỂN ĐỔI CHẾ ĐỘ: DANH SÁCH ⇄ BẢN ĐỒ */}
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: '#f1f5f9',
                  padding: 3,
                  borderRadius: 8,
                  border: '1px solid #cbd5e1'
                }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 6,
                    fontSize: 12.5,
                    fontWeight: viewMode === 'list' ? 700 : 500,
                    background: viewMode === 'list' ? '#ffffff' : 'transparent',
                    color: viewMode === 'list' ? '#0f766e' : '#64748b',
                    border: 'none',
                    boxShadow: viewMode === 'list' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <span>☰</span>
                  <span>Danh sách</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 6,
                    fontSize: 12.5,
                    fontWeight: viewMode === 'map' ? 700 : 500,
                    background: viewMode === 'map' ? '#ffffff' : 'transparent',
                    color: viewMode === 'map' ? '#0f766e' : '#64748b',
                    border: 'none',
                    boxShadow: viewMode === 'map' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <span>🗺️</span>
                  <span>Bản đồ</span>
                </button>
              </div>
            </div>
          </div>

          {busy ? (
            <div className="emptyState">
              <div className="loadingBar" />
              <p>Đang tải danh sách việc làm...</p>
            </div>
          ) : error ? (
            <div className="emptyState">
              <b>{error}</b>
              <button className="primaryBtn" onClick={loadJobs} style={{ marginTop: 10 }}>
                Thử tải lại
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="emptyState" style={{ padding: '40px 20px' }}>
              <span style={{ fontSize: 32 }}>🔍</span>
              <b>Không tìm thấy công việc phù hợp với tiêu chí lọc.</b>
              <p>Hãy thử tăng bán kính khoảng cách hoặc chọn ngày/ca làm khác ở cột lọc bên trái.</p>
              <button
                className="outlineBtn"
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                Đặt lại bộ lọc
              </button>
            </div>
          ) : viewMode === 'map' ? (
            /* CHẾ ĐỘ XEM TRÊN BẢN ĐỒ OPENSTREETMAP */
            <div style={{ marginTop: 8 }}>
              <JobMap
                jobs={filtered}
                workerCoords={workerCoords}
                workerAddress={workerAddress}
                maxDistance={filters.maxDistance}
                onSelectJob={setSelectedJob}
                onUseGPS={handleUseCurrentGPS}
                isLocating={isLocating}
                height={560}
              />
            </div>
          ) : (
            <>
              {/* Lưới hình chữ nhật 3 cột căn chỉnh đẹp mắt (1 dòng 3 việc, 4 dòng = 12 việc / trang) */}
              <div className="grid-3-cols">
                {paginatedJobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    favorite={favorites.includes(job.id)}
                    toggleFav={toggleFav}
                    setSelected={setSelectedJob}
                    isApplied={applied.includes(job.id) || job.hasApplied}
                  />
                ))}
              </div>

              {/* Thanh phân trang chuyển trang tiếp theo */}
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      {selectedJob && (
        <JobModal
          job={selectedJob}
          favorite={favorites.includes(selectedJob.id)}
          toggleFav={toggleFav}
          close={() => setSelectedJob(null)}
          apply={handleApply}
          applied={applied.includes(selectedJob.id)}
          onViewEmployerReviews={(j) => setSelectedEmployerForReviews(j)}
          hasActiveJob={Boolean(activeJob)}
          activeJobTitle={activeJob?.title}
          workerCoords={workerCoords}
        />
      )}

      {selectedEmployerForReviews && (
        <EmployerReviewsModal
          employerId={selectedEmployerForReviews.employer_id}
          companyName={selectedEmployerForReviews.company}
          rating={selectedEmployerForReviews.rating}
          close={() => setSelectedEmployerForReviews(null)}
        />
      )}
    </div>
  );
}
