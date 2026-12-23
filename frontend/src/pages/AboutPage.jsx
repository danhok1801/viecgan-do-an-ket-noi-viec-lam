import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon.jsx';

export function AboutPage({ go: _go }) {
  const navigate = useNavigate();
  const go = (page) => {
    if (page === 'home') navigate('/');
    else if (page === 'jobs') navigate('/jobs');
    else navigate('/' + page);
  };
  const stats = [
    { value: '2.400+', label: 'Ca làm đã kết nối', note: 'Từ ngày ra mắt' },
    { value: '1.800+', label: 'Người lao động', note: 'Đã tạo tài khoản' },
    { value: '350+', label: 'Nhà tuyển dụng', note: 'Nhà hàng, quán cafe, kho vận' },
    { value: '4.9★', label: 'Đánh giá hài lòng', note: 'Từ người lao động & NTD' }
  ];

  const features = [
    { icon: 'shield', title: 'Minh bạch 100%', desc: 'Mọi thông tin về lương, giờ làm, địa điểm hiển thị rõ ràng trước khi ứng tuyển. Không có chi phí ẩn.' },
    { icon: 'check', title: 'Định danh CCCD', desc: 'Người lao động và cơ sở tuyển dụng trải qua bước duyệt tài khoản để tạo môi trường tin cậy.' },
    { icon: 'star', title: 'Đánh giá 2 chiều', desc: 'Sau mỗi ca làm, cả hai bên đều đánh giá đối phương. Uy tín được tích lũy công bằng.' },
    { icon: 'map', title: 'Ưu tiên gần bạn', desc: 'Hệ thống gợi ý việc làm trong bán kính gần nhất, giúp bạn tiết kiệm tối đa thời gian di chuyển.' },
    { icon: 'clock', title: 'Linh hoạt theo ca', desc: 'Chủ động nhận việc theo ca sáng, chiều, tối hoặc cuối tuần mà không ràng buộc hợp đồng dài hạn.' },
    { icon: 'bell', title: 'Thông báo tức thì', desc: 'Nhận thông báo ngay khi đơn ứng tuyển được duyệt hoặc khi có ứng viên mới ứng tuyển.' }
  ];


  const timeline = [
    { month: 'Giai đoạn 1', event: 'Khảo sát nhu cầu thị trường lao động ngắn hạn và phân tích yêu cầu (BRD/SRS)' },
    { month: 'Giai đoạn 2', event: 'Thiết kế kiến trúc hệ thống, cơ sở dữ liệu quan hệ và UI wireframes' },
    { month: 'Giai đoạn 3', event: 'Phát triển RESTful API backend, xác thực JWT và giao diện người dùng React' },
    { month: 'Giai đoạn 4', event: 'Kiểm thử toàn diện, tối ưu trải nghiệm và hoàn thiện đồ án tốt nghiệp' }
  ];

  return (
    <main className="page aboutPage">
      <section className="aboutHero">
        <div className="container aboutHeroInner">
          <div className="eyebrow"><span className="pulse"></span> Đồ án tốt nghiệp hệ thống thông tin</div>
          <h1>Câu chuyện đằng sau <em>ViệcGần</em></h1>
          <p className="aboutLead">
            Chúng tôi nhận thấy hàng nghìn bạn trẻ, sinh viên và người lao động tự do đang tìm ca làm việc thêm mỗi ngày —
            nhưng thiếu một nền tảng đủ minh bạch, đủ tin cậy và đủ gần để họ tự tin bắt đầu mà không sợ bị lừa đảo hay bùng lương.
          </p>
          <div className="aboutHeroBtns">
            <button className="primaryBtn large" onClick={() => go('jobs')}>
              Tìm việc ngay <Icon name="arrow" size={17} />
            </button>
            <button className="outlineBtn large" onClick={() => go('home')}>
              Về trang chủ
            </button>
          </div>
        </div>
      </section>

      <section className="aboutStats">
        <div className="container aboutStatsGrid">
          {stats.map((s, i) => (
            <div key={i} className="aboutStatCard">
              <b>{s.value}</b>
              <span>{s.label}</span>
              <small>{s.note}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="aboutSection">
        <div className="container aboutStory">
          <div className="aboutStoryText">
            <div className="eyebrow small">BỐI CẢNH THỰC TẾ</div>
            <h2>Vấn đề chúng tôi giải quyết</h2>
            <p>
              Hiện nay, việc tìm kiếm ca làm thêm chủ yếu diễn ra rải rác trên các hội nhóm mạng xã hội.
              Người lao động đối mặt với nguy cơ bị bùng tiền công, việc làm sai lệch so với mô tả,
              hoặc phải qua các đầu mối trung gian thu phí môi giới bất hợp lý.
            </p>
            <p>
              Ở chiều ngược lại, các chủ quán cà phê và nhà hàng thường xuyên rơi vào cảnh thiếu người đột xuất,
              đăng bài lên nhóm thì bị trôi tin và không kiểm chứng được tính đáng tin của ứng viên.
            </p>
            <p>
              <strong>ViệcGần</strong> ra đời như một giải pháp số hóa tập trung, kết nối cung - cầu lao động theo ca
              với tiêu chí: minh bạch thông tin, xác thực danh tính và phản hồi chất lượng hai chiều.
            </p>
            <div className="aboutQuote">
              <Icon name="message" size={20} />
              <blockquote>"Rõ việc, rõ lương, đúng ca, gần nhà — không bất ngờ, không thất vọng."</blockquote>
            </div>
          </div>

          <div className="aboutStoryVisual">
            <div className="aboutStoryCard">
              <div className="eyebrow small">Trước khi có ViệcGần</div>
              <ul className="aboutPainList">
                <li><Icon name="close" size={14} /> Tìm việc qua mạng xã hội, nguy cơ lừa đảo cao</li>
                <li><Icon name="close" size={14} /> Không biết rõ thu nhập thực tế trước khi đến</li>
                <li><Icon name="close" size={14} /> Cơ sở kinh doanh không đánh giá được ứng viên</li>
                <li><Icon name="close" size={14} /> Tốn nhiều thời gian gọi điện trao đổi trung gian</li>
              </ul>
            </div>
            <div className="aboutStoryCard aboutStoryCardGood">
              <div className="eyebrow small">Với giải pháp ViệcGần</div>
              <ul className="aboutPainList">
                <li><Icon name="check" size={14} /> Thông tin ca làm và mức lương hiển thị minh bạch</li>
                <li><Icon name="check" size={14} /> Người dùng được xác thực định danh CCCD</li>
                <li><Icon name="check" size={14} /> Điểm uy tín và lịch sử đánh giá 2 chiều công khai</li>
                <li><Icon name="check" size={14} /> Ứng tuyển và nhận việc nhanh chóng trong 1 thao tác</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="aboutFeaturesSection">
        <div className="container">
          <div className="sectionHead centered">
            <div>
              <div className="eyebrow small">GIÁ TRỊ CỐT LÕI</div>
              <h2>Được tối ưu cho người dùng Việt Nam</h2>
            </div>
          </div>
          <div className="aboutFeaturesGrid">
            {features.map((f, i) => (
              <div key={i} className="aboutFeatureCard">
                <div className="aboutFeatureIcon"><Icon name={f.icon} size={22} /></div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="aboutSection aboutTimelineSection">
        <div className="container">
          <div className="sectionHead centered" style={{ marginBottom: 36 }}>
            <div>
              <div className="eyebrow small">LỘ TRÌNH ĐỒ ÁN</div>
              <h2>Từ nghiên cứu đến sản phẩm hoàn thiện</h2>
            </div>
          </div>
          <div className="aboutTimeline">
            {timeline.map((t, i) => (
              <div key={i} className="aboutTimelineItem">
                <div className="aboutTimelineDot"><Icon name="check" size={12} /></div>
                <div className="aboutTimelineContent">
                  <span>{t.month}</span>
                  <p>{t.event}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="aboutSection" style={{ background: '#f8fafc', padding: '60px 0' }}>
        <div className="container" style={{ maxWidth: 850 }}>
          <div
            style={{
              background: '#ffffff',
              border: '1.5px solid #e2e8f0',
              borderRadius: 20,
              padding: '44px 32px',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05)',
              textAlign: 'center'
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                fontSize: 15,
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#0f766e',
                background: '#ccfbf1',
                padding: '6px 20px',
                borderRadius: 9999,
                border: '1px solid #99f6e4',
                marginBottom: 16
              }}
            >
              ĐỘI NGŨ THỰC HIỆN ĐỒ ÁN
            </div>

            <h2
              style={{
                fontSize: 30,
                fontWeight: 800,
                color: '#0f172a',
                margin: '0 0 10px',
                letterSpacing: '-0.5px'
              }}
            >
              Sinh viên: <span style={{ color: '#0f766e' }}>Đỗ Quang Danh</span>
            </h2>

            <p
              style={{
                color: '#334155',
                fontSize: 16,
                fontWeight: 600,
                margin: '0 0 28px',
                lineHeight: 1.6
              }}
            >
              Khoa Công nghệ Thông tin - Đại học Công nghệ Giao thông vận tải
            </p>

            <div
              className="aboutAdvisor"
              style={{
                maxWidth: 620,
                margin: '0 auto',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                background: '#f0fdfa',
                border: '1.5px solid #99f6e4',
                borderRadius: 14,
                padding: '16px 26px',
                color: '#0f766e',
                fontSize: 15,
                boxShadow: '0 4px 12px rgba(15, 118, 110, 0.08)'
              }}
            >
              <Icon name="star" size={20} />
              <span style={{ color: '#134e4a', lineHeight: 1.5 }}>
                Giảng viên hướng dẫn: <strong style={{ color: '#0f766e', fontSize: 16 }}>Thầy Lê Trung Kiên</strong> — Bộ môn Công nghệ thông tin
              </span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default AboutPage;
