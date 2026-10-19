import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Icon } from '../components/Icon.jsx';
import { JobCard } from '../components/JobCard.jsx';

export default function HomePage({ query, setQuery, filtered, favorites, toggleFav, setSelected, jobsError, retry }) {
  const navigate = useNavigate();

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
        <div className="container heroGrid">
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
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Bạn muốn tìm công việc gì?"
                  onKeyDown={(e) => e.key === 'Enter' && navigate('/jobs')}
                />
              </div>
              <div className="searchField area">
                <Icon name="map" />
                <span>Hà Nội</span>
              </div>
              <button onClick={() => navigate('/jobs')} className="searchBtn">
                Tìm việc <Icon name="arrow" size={17} />
              </button>
            </div>

            <div className="quickTags">
              <span>Phổ biến:</span>
              <button onClick={() => { setQuery('phụ bếp'); navigate('/jobs'); }}>Phụ bếp</button>
              <button onClick={() => { setQuery('phục vụ'); navigate('/jobs'); }}>Phục vụ</button>
              <button onClick={() => { setQuery('bốc xếp'); navigate('/jobs'); }}>Bốc xếp</button>
              <button onClick={() => { setQuery('đóng gói'); navigate('/jobs'); }}>Đóng gói</button>
            </div>
          </div>

          <div className="heroCard">
            <div className="miniMap">
              <div className="mapGrid"></div>
              <div className="mapPin p1"></div>
              <div className="mapPin p2"></div>
              <div className="mapPin p3"></div>
              <div className="mapCenter">Bạn đang ở đây</div>
            </div>
            <div className="nearby">
              <div>
                <b>Việc quanh bạn</b>
                <span>Trong bán kính 7km</span>
              </div>
              <strong>{filtered.length}+ <small>việc đang mở</small></strong>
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

      {/* Featured Jobs */}
      <section className="section">
        <div className="container">
          <div className="sectionHead">
            <div>
              <div className="eyebrow small">VIỆC MỚI TRONG NGÀY</div>
              <h2>Việc làm ngắn hạn nổi bật</h2>
              <p>Ưu tiên những công việc rõ ràng, gần bạn và phù hợp thời gian rảnh.</p>
            </div>
            <Link to="/jobs" className="textBtn" style={{ textDecoration: 'none' }}>
              Xem tất cả ({filtered.length}) <Icon name="arrow" size={16} />
            </Link>
          </div>

          <div className="jobGrid">
            {filtered.slice(0, 4).map((j) => (
              <JobCard
                key={j.id}
                job={j}
                favorite={favorites.includes(j.id)}
                toggleFav={toggleFav}
                setSelected={setSelected}
              />
            ))}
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
