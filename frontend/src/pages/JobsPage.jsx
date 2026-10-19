import React from 'react';
import { Icon } from '../components/Icon.jsx';
import { JobRow } from '../components/JobCard.jsx';

export function JobsPage({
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
            <option>Tất cả khu vực</option>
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
            <option>Tất cả loại việc</option>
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
          <select value={minPay} onChange={(e) => setMinPay(e.target.value)}>
            <option value="">Tất cả mức lương</option>
            <option value="150000">Từ 150.000đ/ca</option>
            <option value="200000">Từ 200.000đ/ca</option>
            <option value="250000">Từ 250.000đ/ca</option>
            <option value="300000">Từ 300.000đ/ca</option>
          </select>
        </div>

        <div className="contentSplit">
          {/* Cột lọc bên trái */}
          <aside className="filterPanel">
            <b><Icon name="filter" /> Bộ lọc nâng cao</b>

            <label>Bán kính khoảng cách</label>
            <div className="filterChips">
              {[3, 5, 7, 100].map((n) => (
                <button
                  key={n}
                  className={maxDistance === n ? 'selected' : ''}
                  onClick={() => setMaxDistance(n)}
                >
                  {n === 100 ? 'Tất cả' : `≤ ${n} km`}
                </button>
              ))}
            </div>

            <label>Uy tín nhà tuyển dụng</label>
            <div className="checkLine">
              <input
                type="checkbox"
                checked={onlyVerified}
                onChange={(e) => setOnlyVerified(e.target.checked)}
              />
              Chỉ hiện cơ sở đã xác thực
            </div>

            <div className="safeBox">
              <Icon name="shield" />
              <div>
                <b>Ưu tiên việc làm an toàn</b>
                <p>Nền tảng kiểm duyệt thông tin và cam kết trả lương đúng hẹn.</p>
              </div>
            </div>
          </aside>

          {/* Cột danh sách kết quả bên phải */}
          <div className="results">
            {jobsError && (
              <div className="adminNotice">
                <b>Lỗi tải dữ liệu từ máy chủ</b>
                <p>{jobsError}</p>
                <button className="outlineBtn" onClick={retry}>Thử tải lại</button>
              </div>
            )}

            <div className="resultTop">
              <span>Hiển thị {filtered.length} kết quả</span>
              <select
                aria-label="Sắp xếp kết quả"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="relevant">Ưu tiên việc cần gấp</option>
                <option value="pay-desc">Mức lương: Cao đến thấp</option>
                <option value="pay-asc">Mức lương: Thấp đến cao</option>
                <option value="distance">Khoảng cách gần nhất</option>
              </select>
            </div>

            {filtered.map((j) => (
              <JobRow
                key={j.id}
                job={j}
                favorite={favorites.includes(j.id)}
                toggleFav={toggleFav}
                setSelected={setSelected}
              />
            ))}

            {!jobsError && filtered.length === 0 && (
              <div className="empty">
                <div className="emptyIcon"><Icon name="search" size={28} /></div>
                <h3>Chưa tìm thấy công việc phù hợp</h3>
                <p>Thử điều chỉnh lại bộ lọc hoặc thay đổi từ khóa tìm kiếm.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default JobsPage;
