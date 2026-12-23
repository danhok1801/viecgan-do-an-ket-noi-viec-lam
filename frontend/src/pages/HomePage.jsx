import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Icon } from '../components/Icon.jsx';
import { JobCard } from '../components/JobCard.jsx';
import AdvancedJobFilter, { DEFAULT_FILTERS, countActiveFilters } from '../components/AdvancedJobFilter.jsx';
import SidebarJobFilter from '../components/SidebarJobFilter.jsx';
import Pagination from '../components/Pagination.jsx';

export default function HomePage({
  query, setQuery,
  filters, setFilters,
  isFilterOpen, setIsFilterOpen,
  filtered = [], allJobsCount = 0,
  favorites, toggleFav,
  setSelected, jobsError, retry,
  categories = [], locations = []
}) {
  const navigate = useNavigate();
  const activeFilterCount = filters ? countActiveFilters(filters) : 0;

  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 12; // 1 dòng 3 việc x 4 dòng = 12 việc / trang

  // Khi bộ lọc thay đổi, tự động quay về trang 1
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
      const el = document.getElementById('featured-jobs-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const workerBenefits = [
    { icon: 'map', title: 'Việc gần bạn 3–7km', desc: 'Lọc theo từng quận huyện Hà Nội, tiết kiệm tối đa thời gian di chuyển.' },
    { icon: 'clock', title: 'Linh hoạt theo ca', desc: 'Ca sáng, chiều, tối hoặc cuối tuần — chủ động đăng ký ca phù hợp lịch học.' },
    { icon: 'shield', title: 'Thông tin minh bạch', desc: 'Rõ mức tiền công trên ca, địa điểm và quyền lợi trước khi bấm ứng tuyển.' },
    { icon: 'star', title: 'Tích lũy uy tín', desc: 'Đánh giá 2 chiều công bằng giúp bạn dễ dàng nhận việc ở các ca kế tiếp.' }
  ];

  const employerBenefits = [
    { icon: 'plus', title: 'Đăng tin trong 2 phút', desc: 'Nhập thông tin ca làm, hiển thị ngay trên hệ thống tìm việc xung quanh cơ sở.' },
    { icon: 'shield', title: 'Ứng viên định danh CCCD', desc: 'Hồ sơ người lao động đã đối chiếu CCCD và ảnh chân dung có cổ giúp an tâm nhận việc.' },
    { icon: 'star', title: 'Xem trước lịch sử đánh giá', desc: 'Kiểm tra điểm uy tín và nhận xét từ các ca làm trước của ứng viên.' },
    { icon: 'check', title: 'Duyệt nhanh 1 chạm', desc: 'Nhận hoặc từ chối ứng viên trực tiếp trên dòng, thông báo tức thì.' }
  ];

  return (
    <main>
      {jobsError && (
        <section className="container" style={{ paddingTop: 18 }}>
          <div className="adminNotice">
            <b>Chưa tải được danh sách việc làm</b>
            <p>{jobsError}</p>
            <button className="outlineBtn" onClick={retry}>Thử tải lại</button>
          </div>
        </section>
      )}

      {/* Hero Section */}
      <section className="hero">
        <div
          className="container heroGrid"
          style={{
            width: 'min(1240px, calc(100% - 32px))',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.28fr)',
            gap: 36,
            alignItems: 'center'
          }}
        >
          <div>
            <div className="eyebrow"><span className="pulse"></span> Việc ngắn hạn · Hà Nội</div>
            <h1>Tìm việc <em>gần bạn.</em><br />Làm ngay, nhận đúng.</h1>
            <p className="heroLead">
              Kết nối trực tiếp người lao động với công việc theo ca hoặc theo ngày — rõ mức thu nhập,
              địa điểm minh bạch và thời gian trước khi nhận việc.
            </p>

            <div className="searchBox">
              <div className="searchField">
                <Icon name="search" />
                <input
                  value={filters ? filters.query : (query || '')}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (setFilters) setFilters((prev) => ({ ...prev, query: val }));
                    else if (setQuery) setQuery(val);
                  }}
                  placeholder="Bạn muốn tìm công việc gì?"
                  onKeyDown={(e) => e.key === 'Enter' && navigate('/jobs')}
                />
              </div>
              <div className="searchField area" style={{ minWidth: 150 }}>
                <Icon name="map" />
                <select
                  value={filters?.area || 'Tất cả khu vực'}
                  onChange={(e) => {
                    if (setFilters) setFilters((prev) => ({ ...prev, area: e.target.value }));
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    outline: 'none',
                    cursor: 'pointer',
                    fontWeight: 600,
                    fontSize: 13,
                    width: '100%',
                    color: '#0f172a'
                  }}
                >
                  <option value="Tất cả khu vực">Toàn Hà Nội</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.name}>{loc.name}</option>
                  ))}
                </select>
              </div>
              <button onClick={() => navigate('/jobs')} className="searchBtn">
                Tìm việc <Icon name="arrow" size={17} />
              </button>
            </div>

            <div className="quickTags">
              <span>Phổ biến:</span>
              {['phụ bếp', 'phục vụ', 'bốc xếp', 'đóng gói', 'pha chế', 'thu ngân'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  style={{
                    background: (filters?.query || '').toLowerCase() === tag ? '#0f766e' : '',
                    color: (filters?.query || '').toLowerCase() === tag ? '#ffffff' : ''
                  }}
                  onClick={() => {
                    const nextVal = (filters?.query || '').toLowerCase() === tag ? '' : tag;
                    if (setFilters) setFilters((p) => ({ ...p, query: nextVal }));
                    else if (setQuery) setQuery(nextVal);
                  }}
                >
                  {tag.charAt(0).toUpperCase() + tag.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div
            className="heroCard"
            style={{
              padding: '16px',
              borderRadius: 22,
              background: '#ffffff',
              border: '1px solid #e2ebe8',
              boxShadow: '0 20px 50px rgba(15,118,110,0.16)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              width: '100%',
              boxSizing: 'border-box'
            }}
          >
            <div
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                border: '1px solid #d8e5e1',
                background: '#f8fafc',
                position: 'relative',
                boxShadow: '0 4px 16px rgba(0,0,0,0.06)'
              }}
            >
              <img
                src="/hero-job-categories.png"
                alt="8 Lĩnh vực việc làm theo ca phổ biến nhất tại ViệcGần: Dịch vụ, Vận chuyển, Phục vụ, Kho vận, Sự kiện, Chạy tiệc, Xây dựng, Trợ giảng"
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                  objectFit: 'contain'
                }}
              />
            </div>

            <div
              className="nearby"
              style={{
                padding: '4px 6px 2px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10
              }}
            >
              <div>
                <b style={{ fontSize: 16, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800 }}>
                  <span>🌟</span> 8 Lĩnh vực việc làm theo ca phổ biến nhất
                </b>
                <span style={{ fontSize: 12.5, color: '#64748b', marginTop: 3, display: 'block' }}>
                  Dịch vụ · Vận chuyển · Phục vụ · Kho vận · Sự kiện · Chạy tiệc · Xây dựng · Trợ giảng
                </span>
              </div>
              <div style={{ textAlign: 'right', minWidth: 90 }}>
                <strong style={{ fontSize: 22, color: 'var(--brand)', fontWeight: 800 }}>{filtered.length}+</strong>
                <small style={{ display: 'block', fontSize: 12, color: '#64748b', fontWeight: 600 }}>việc đang mở</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Highlights */}
      <section className="trust">
        <div className="container trustGrid">
          <div>
            <span className="trustIcon"><Icon name="shield" /></span>
            <div>
              <b>Thông tin minh bạch</b>
              <span>Biết trước mức lương, giờ làm và địa chỉ cụ thể.</span>
            </div>
          </div>
          <div>
            <span className="trustIcon"><Icon name="check" /></span>
            <div>
              <b>Người dùng xác thực</b>
              <span>Định danh CCCD giúp cả hai bên yên tâm kết nối.</span>
            </div>
          </div>
          <div>
            <span className="trustIcon"><Icon name="star" /></span>
            <div>
              <b>Đánh giá hai chiều</b>
              <span>Uy tín được tích lũy công bằng sau mỗi ca làm.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Jobs - Chia 2 cột: Bộ lọc nâng cao bên trái & Danh sách việc làm bên phải */}
      <section className="section" id="featured-jobs-section">
        <div className="container">
          <div className="sectionHead">
            <div>
              <div className="eyebrow small">VIỆC MỚI TRONG NGÀY</div>
              <h2>Việc làm ngắn hạn nổi bật</h2>
              <p>
                {activeFilterCount > 0
                  ? `Đang áp dụng ${activeFilterCount} tiêu chí lọc nâng cao ở cột trái · Tìm thấy ${filtered.length} việc làm phù hợp.`
                  : `Bộ lọc nâng cao bên trái giúp bạn lọc nhanh theo ngày, ca, mức lương & bán kính.`}
              </p>
            </div>
            <Link to="/jobs" className="textBtn" style={{ textDecoration: 'none' }}>
              Xem toàn bộ ({filtered.length}) <Icon name="arrow" size={16} />
            </Link>
          </div>

          <div className="contentSplit" style={{ marginTop: 20 }}>
            {/* CỘT LỌC NÂNG CAO BÊN TRÁI THAY THẾ BỘ LỌC CŨ */}
            {filters && setFilters && (
              <SidebarJobFilter
                filters={filters}
                setFilters={setFilters}
                categories={categories}
                locations={locations}
                totalResults={filtered.length}
                onReset={() => setFilters(DEFAULT_FILTERS)}
              />
            )}

            {/* Cột danh sách việc làm bên phải */}
            <div className="results">
              {filtered.length === 0 ? (
                <div className="emptyState" style={{ padding: '36px 16px', background: '#f8fafc', borderRadius: 16 }}>
                  <span style={{ fontSize: 36 }}>🔍</span>
                  <b>Không tìm thấy việc làm phù hợp với bộ lọc hiện tại.</b>
                  <p>Hãy thử chọn "Tất cả các ngày", mở rộng bán kính ở cột lọc bên trái.</p>
                  {setFilters && (
                    <button
                      type="button"
                      className="outlineBtn"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      style={{ marginTop: 10 }}
                    >
                      Xóa tất cả bộ lọc
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Lưới 3 cột căn chỉnh đẹp mắt (1 dòng 3 việc, 4 dòng = 12 việc / trang) */}
                  <div className="grid-3-cols">
                    {paginatedJobs.map((j) => (
                      <JobCard
                        key={j.id}
                        job={j}
                        favorite={favorites.includes(j.id)}
                        toggleFav={toggleFav}
                        setSelected={setSelected}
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
        </div>
      </section>

      {/* 2 Khối giá trị tích hợp từ LandingPages */}
      <section className="section" style={{ background: '#fff', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
        <div className="container">
          <div className="sectionHead centered">
            <div>
              <div className="eyebrow small">GIẢI PHÁP 2 CHIỀU</div>
              <h2>Được thiết kế cho cả Người lao động & Nhà tuyển dụng</h2>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32, marginTop: 24 }}>
            {/* Khối Người lao động */}
            <div style={{ padding: 28, background: '#f8fafc', borderRadius: 16, border: '1px solid var(--line)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <span className="brandMark" style={{ width: 36, height: 36 }}><Icon name="user" size={18} /></span>
                <div>
                  <b style={{ fontSize: 18 }}>Dành cho Người tìm việc</b>
                  <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Tìm việc ca ngắn, nhận tiền minh bạch</span>
                </div>
              </div>

              <div style={{ display: 'grid', gap: 12, margin: '20px 0' }}>
                {workerBenefits.map((b, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ color: 'var(--brand)', marginTop: 2 }}><Icon name={b.icon} size={16} /></span>
                    <div>
                      <b style={{ fontSize: 14 }}>{b.title}</b>
                      <p style={{ fontSize: 13, color: 'var(--muted)', margin: '2px 0 0' }}>{b.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <Link to="/jobs" className="primaryBtn full" style={{ textDecoration: 'none' }}>
                Tìm ca làm việc ngay <Icon name="arrow" size={16} />
              </Link>
            </div>

            {/* Khối Nhà tuyển dụng */}
            <div style={{ padding: 28, background: '#f8fafc', borderRadius: 16, border: '1px solid var(--line)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <span className="brandMark" style={{ width: 36, height: 36, background: 'var(--orange)' }}>
                  <Icon name="brief" size={18} />
                </span>
                <div>
                  <b style={{ fontSize: 18 }}>Dành cho Nhà tuyển dụng</b>
                  <span style={{ fontSize: 13, color: 'var(--muted)', display: 'block' }}>Tuyển nhân sự ca kíp cấp tốc, đáng tin cậy</span>
                </div>
              </div>

              <div style={{ display: 'grid', gap: 12, margin: '20px 0' }}>
                {employerBenefits.map((b, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ color: 'var(--orange)', marginTop: 2 }}><Icon name={b.icon} size={16} /></span>
                    <div>
                      <b style={{ fontSize: 14 }}>{b.title}</b>
                      <p style={{ fontSize: 13, color: 'var(--muted)', margin: '2px 0 0' }}>{b.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <Link to="/login" className="primaryBtn full" style={{ background: 'var(--orange)', textDecoration: 'none' }}>
                Đăng tin tuyển dụng ngay <Icon name="arrow" size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Bước */}
      <section className="how">
        <div className="container">
          <div className="sectionHead centered">
            <div>
              <div className="eyebrow small">ĐƠN GIẢN 3 BƯỚC</div>
              <h2>Từ tìm việc đến đi làm</h2>
            </div>
          </div>
          <div className="steps">
            <div className="step">
              <span>01</span>
              <div>
                <h3>Tìm việc phù hợp</h3>
                <p>Lọc theo khu vực quận huyện, khung giờ ca làm và mức lương mong muốn.</p>
              </div>
            </div>
            <div className="step">
              <span>02</span>
              <div>
                <h3>Xem và nhận việc</h3>
                <p>Kiểm tra thông tin nhà tuyển dụng, đánh giá uy tín trước khi ứng tuyển.</p>
              </div>
            </div>
            <div className="step">
              <span>03</span>
              <div>
                <h3>Hoàn thành & đánh giá</h3>
                <p>Đi làm đúng giờ, nhận đủ lương và để lại đánh giá 2 chiều minh bạch.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
