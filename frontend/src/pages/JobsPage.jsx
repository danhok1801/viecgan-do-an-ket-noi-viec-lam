import React, { useState, useEffect, useMemo } from 'react';
import { Icon } from '../components/Icon.jsx';
import { JobCard, JobRow } from '../components/JobCard.jsx';
import AdvancedJobFilter, { DEFAULT_FILTERS, countActiveFilters } from '../components/AdvancedJobFilter.jsx';
import SidebarJobFilter from '../components/SidebarJobFilter.jsx';
import Pagination from '../components/Pagination.jsx';

export function JobsPage({
  filters, setFilters,
  isFilterOpen, setIsFilterOpen,
  query, setQuery,
  area, setArea,
  type, setType,
  minPay, setMinPay,
  filtered, favorites, toggleFav,
  setSelected, jobsError, retry,
  maxDistance, setMaxDistance,
  onlyVerified, setOnlyVerified,
  sortBy, setSortBy,
  categories = [], locations = []
}) {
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
      const el = document.getElementById('jobs-page-results');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };
  return (
    <main className="page">
      <div className="container">
        <div className="pageTitle">
          <div>
            <div className="eyebrow small">TÌM VIỆC LÀM THEO CA</div>
            <h1>Việc làm ngắn hạn tại Hà Nội</h1>
            <p>Có {filtered.length} công việc phù hợp với tiêu chí của bạn hôm nay.</p>
          </div>
        </div>

        {/* Thanh tìm kiếm và bộ lọc nhanh */}
        <div className="searchBar">
          <div className="searchField">
            <Icon name="search" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tên công việc, cửa hàng, địa điểm..."
            />
          </div>
          <select value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="Tất cả khu vực">Tất cả khu vực</option>
            {locations && locations.length > 0 ? (
              locations.map((loc) => (
                <option key={loc.id} value={loc.name}>{loc.name}</option>
              ))
            ) : (
              <>
                <option>Cầu Giấy</option>
                <option>Đống Đa</option>
                <option>Hai Bà Trưng</option>
                <option>Ba Đình</option>
                <option>Thanh Xuân</option>
                <option>Nam Từ Liêm</option>
                <option>Hoàn Kiếm</option>
              </>
            )}
          </select>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="Tất cả loại việc">Tất cả loại việc</option>
            {categories && categories.length > 0 ? (
              categories.map((cat) => (
                <option key={cat.id} value={cat.name}>{cat.name}</option>
              ))
            ) : (
              <>
                <option>Nhà hàng</option>
                <option>F&B</option>
                <option>Kho vận</option>
                <option>Sự kiện</option>
                <option>Dịch vụ</option>
              </>
            )}
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="nearest">Gần tôi nhất</option>
            <option value="pay_desc">Lương cao nhất</option>
            <option value="urgent">Cần gấp trước</option>
            <option value="newest">Mới nhất</option>
          </select>
          {setFilters && (
            <button
              type="button"
              onClick={() => setIsFilterOpen && setIsFilterOpen(!isFilterOpen)}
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
                gap: 6
              }}
            >
              <Icon name="sliders" size={15} />
              <span>Bộ lọc nâng cao</span>
              {filters && countActiveFilters(filters) > 0 && (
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
          )}
        </div>

        <div className="contentSplit" style={{ marginTop: 20 }}>
          {/* CỘT LỌC NÂNG CAO BÊN TRÁI THAY THẾ BỘ LỌC NHANH */}
          {filters && setFilters ? (
            <SidebarJobFilter
              filters={filters}
              setFilters={setFilters}
              categories={categories}
              locations={locations}
              totalResults={filtered.length}
              onReset={() => setFilters(DEFAULT_FILTERS)}
            />
          ) : (
            <aside className="filterPanel">
              <b><Icon name="filter" /> Bộ lọc việc làm</b>
            </aside>
          )}

          {/* Cột danh sách kết quả bên phải */}
          <div className="results" id="jobs-page-results">
            {jobsError && (
              <div className="adminNotice">
                <b>Lỗi tải dữ liệu từ máy chủ</b>
                <p>{jobsError}</p>
                <button className="outlineBtn" onClick={retry}>Thử tải lại</button>
              </div>
            )}

            <div className="resultTop">
              <span>Hiển thị <b>{filtered.length}</b> kết quả (Trang {currentPage}/{totalPages})</span>
              <select
                aria-label="Sắp xếp kết quả"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="nearest">Khoảng cách gần nhất</option>
                <option value="pay_desc">Mức lương: Cao đến thấp</option>
                <option value="urgent">Ưu tiên việc cần gấp</option>
                <option value="newest">Mới nhất</option>
              </select>
            </div>

            {filtered.length === 0 && !jobsError ? (
              <div className="empty">
                <div className="emptyIcon"><Icon name="search" size={28} /></div>
                <h3>Chưa tìm thấy công việc phù hợp</h3>
                <p>Thử điều chỉnh lại bộ lọc hoặc thay đổi từ khóa tìm kiếm.</p>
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
    </main>
  );
}

export default JobsPage;
