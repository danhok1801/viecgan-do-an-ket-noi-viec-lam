import React from 'react';
import { Icon } from './Icon.jsx';
import { formatMoney, formatDistance, formatFullWorkDate } from '../services/api.js';
import JobLocationMapPreview from './JobLocationMapPreview.jsx';
import ReputationBadge from './ReputationBadge.jsx';

export function JobModal({
  job,
  favorite,
  toggleFav,
  close,
  apply,
  applied,
  onViewEmployerReviews,
  hasActiveJob,
  activeJobTitle,
  workerCoords = null
}) {
  const [previewImage, setPreviewImage] = React.useState(null);
  const isExpired = Boolean(job.shiftStartAt && new Date(job.shiftStartAt) <= new Date());
  const isFilled = job.status === 'filled' || (job.slots && (job.acceptedCount >= job.slots)) || job.status === 'cancelled' || isExpired;

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal jobModal" style={{ maxHeight: '92vh', overflowY: 'auto' }}>
        <div className="modalHead">
          {job.businessPhoto || job.employerAvatar ? (
            <div
              style={{ position: 'relative', cursor: 'pointer', display: 'inline-block' }}
              onClick={() => setPreviewImage(job.businessPhoto || job.employerAvatar)}
              title="Nhấp để xem rõ mặt / cơ sở NTD"
            >
              <img
                src={job.businessPhoto || job.employerAvatar}
                alt={job.company}
                className="companyLogo largeLogo"
                style={{ width: 56, height: 56, borderRadius: 12, objectFit: 'cover' }}
              />
              <span
                style={{
                  position: 'absolute',
                  bottom: -4,
                  right: -4,
                  background: '#0f766e',
                  color: '#fff',
                  borderRadius: '50%',
                  width: 20,
                  height: 20,
                  fontSize: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                }}
                title="Phóng to xem rõ"
              >
                🔍
              </span>
            </div>
          ) : (
            <div className="companyLogo largeLogo">{(job.company || 'N').charAt(0)}</div>
          )}
          <button
            className={favorite ? 'heart active' : 'heart'}
            onClick={() => toggleFav(job.id)}
          >
            <Icon name="heart" />
          </button>
        </div>

        <div className="jobMeta" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {job.urgent && <span className="tag urgent">Cần gấp</span>}
          <span className="tag">{job.type}</span>
          {isFilled ? (
            <span className="tag" style={{ background: '#fee2e2', color: '#b91c1c', fontWeight: 700 }}>
              🔒 Đã đủ người (Đã khóa)
            </span>
          ) : (
            <span className="tag" style={{ background: '#ecfdf5', color: '#047857' }}>
              Tuyển {job.acceptedCount || 0}/{job.slots || 1} người
            </span>
          )}
          {job.verified && (
            <span className="tag verifiedTag">
              <Icon name="shield" size={12} /> Đã xác thực
            </span>
          )}
          {job.employerReputationScore !== null && job.employerReputationScore !== undefined && (
            <ReputationBadge score={job.employerReputationScore} level={job.employerReputationLevel} size="sm" />
          )}
        </div>

        <h2>{job.title}</h2>
        <div className="companyReviewLine" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <p className="company" style={{ margin: 0 }}>
            <b>{job.company}</b> · {job.rating} ★
            {job.employerOnTimePayRate !== null && job.employerOnTimePayRate !== undefined && (
              <span style={{ marginLeft: 8, fontSize: 13, color: '#0f766e', background: '#f0fdfa', padding: '2px 8px', borderRadius: 6, fontWeight: 600 }}>
                💰 {job.employerOnTimePayRate}% trả đúng hạn
              </span>
            )}
          </p>
          <button
            type="button"
            className="textBtn seeReviewsBtn"
            onClick={() => onViewEmployerReviews?.(job)}
          >
            Xem đánh giá cơ sở ({job.rating}★)
          </button>
        </div>

        {/* Cảnh báo nếu NTD ở mức Yếu */}
        {job.employerReputationLevel === 'yeu' && (
          <div style={{ margin: '10px 0', padding: '10px 14px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, color: '#92400e', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>⚠️</span>
            <div>
              <b>Cảnh báo uy tín:</b> Nhà tuyển dụng này đang ở mức uy tín Yếu ({job.employerReputationScore || 0} điểm). Hãy trao đổi rõ ràng về điều kiện thanh toán và công việc trước khi ứng tuyển.
            </div>
          </div>
        )}

        {/* BANNER LỊCH ĐI LÀM NỔI BẬT */}
        <div style={{
          margin: '14px 0',
          padding: '12px 16px',
          background: '#f0fdfa',
          border: '1px solid #99f6e4',
          borderRadius: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          color: '#0f766e'
        }}>
          <span style={{ fontSize: 24 }}>🗓️</span>
          <div style={{ flex: 1, fontSize: 13.5, lineHeight: 1.5 }}>
            <span style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#0d9488', fontWeight: 700, display: 'block' }}>
              LỊCH ĐI LÀM CHÍNH THỨC
            </span>
            <b style={{ fontSize: 15, color: '#134e4a' }}>
              {formatFullWorkDate(job.shiftStartAt, job.shift)}
            </b>
            <span style={{ display: 'block', color: '#0f766e', marginTop: 2, fontSize: 13 }}>
              ⏰ Khung giờ ca làm: <b>{job.shift}</b>
            </span>
          </div>
        </div>

        <div className="detailGrid">
          <div>
            <span>Thu nhập</span>
            <b>{formatMoney(job.pay)} / ca</b>
          </div>
          <div>
            <span>Ngày đi làm</span>
            <b style={{ color: '#0f766e' }}>
              📅 {formatFullWorkDate(job.shiftStartAt, job.shift)}
            </b>
          </div>
          <div>
            <span>Khung giờ ca</span>
            <b>⏰ {job.shift}</b>
          </div>
          <div>
            <span>Địa điểm</span>
            <b>{job.location}</b>
          </div>
          <div>
            <span>Số lượng cần</span>
            <b>{job.slots || 1} người ({job.acceptedCount || 0} đã nhận)</b>
          </div>
          {job.phone && (
            <div>
              <span>SĐT Liên hệ NTD</span>
              <b>
                <a
                  href={`tel:${job.phone}`}
                  style={{ color: 'var(--brand, #0f766e)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  📞 {job.phone}
                </a>
              </b>
            </div>
          )}
        </div>

        {/* GIAI ĐOẠN 2, 3 & 5: BẢN ĐỒ VỊ TRÍ, ĐƯỜNG LINK TỌA ĐỘ VÀ NÚT CHỈ ĐƯỜNG GG MAPS */}
        <div className="detailSection" style={{ borderTop: 'none', paddingTop: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>📍 Vị trí nơi làm việc & Chỉ đường</span>
              {job.distance > 0 && (
                <span
                  style={{
                    fontSize: 11,
                    color: '#047857',
                    background: '#dcfce7',
                    padding: '2px 8px',
                    borderRadius: 10,
                    fontWeight: 700
                  }}
                >
                  Cách bạn ~{job.distance} km
                </span>
              )}
            </h3>
          </div>
          <JobLocationMapPreview job={job} workerCoords={workerCoords} />
        </div>

        <div className="detailSection">
          <h3>Mô tả công việc</h3>
          <p>{job.desc}</p>
        </div>

        {/* Nhắc nhở nếu đang có ca làm khác */}
        {hasActiveJob && (
          <div
            style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: 10,
              padding: '12px 14px',
              margin: '14px 0',
              fontSize: 13,
              color: '#1e40af',
              lineHeight: 1.5
            }}
          >
            <b>ℹ️ Lưu ý lịch làm việc:</b>
            <div>
              Bạn hiện đang nhận ca làm <b>"{activeJobTitle}"</b>. Bạn vẫn có thể ứng tuyển thêm công việc này nếu sắp xếp được thời gian ca làm hợp lý.
            </div>
          </div>
        )}

        {/* Thông báo nếu việc đã khóa vì đến giờ bắt đầu hoặc đã đủ người */}
        {isExpired ? (
          <div
            style={{
              background: '#fee2e2',
              border: '1.5px solid #f87171',
              borderRadius: 10,
              padding: '12px 14px',
              margin: '14px 0',
              fontSize: 13,
              color: '#991b1b',
              lineHeight: 1.5
            }}
          >
            <b>🔒 Tin tuyển dụng đã tự động khóa:</b>
            <div>Ca làm việc này đã đến hoặc quá thời gian bắt đầu. Hệ thống đã tự động khóa nhận thêm người theo thời gian thực!</div>
          </div>
        ) : isFilled ? (
          <div
            style={{
              background: '#fee2e2',
              border: '1px solid #f87171',
              borderRadius: 10,
              padding: '12px 14px',
              margin: '14px 0',
              fontSize: 13,
              color: '#991b1b',
              lineHeight: 1.5
            }}
          >
            <b>🔒 Tin tuyển dụng đã khóa:</b>
            <div>Ca làm này đã nhận đủ số lượng người đăng ký. Vui lòng tham khảo các việc làm khác xung quanh bạn!</div>
          </div>
        ) : null}

        <div className="detailSection">
          <h3>Trước khi nhận việc</h3>
          <div className="safetyList">
            <span style={{ color: '#0f766e', fontWeight: 700 }}>
              <Icon name="check" /> Vui lòng xác nhận nhận việc với nhà tuyển dụng qua SỐ ĐIỆN THOẠI để tránh mất thời gian đôi bên{job.phone ? ` (📞 ${job.phone})` : ''}
            </span>
            <span><Icon name="check" /> Kiểm tra kỹ địa điểm và khung giờ ca làm</span>
            <span><Icon name="check" /> Xem đánh giá uy tín từ các lao động trước</span>
            <span><Icon name="check" /> Không chuyển tiền đặt cọc dưới bất kỳ hình thức nào</span>
          </div>

        </div>

        <div className="modalActions">
          <button className="outlineBtn" onClick={close}>Để sau</button>

          {isExpired ? (
            <button className="outlineBtn" disabled style={{ opacity: 0.7, cursor: 'not-allowed', color: '#b91c1c', borderColor: '#fca5a5', background: '#fef2f2', fontWeight: 600 }}>
              🔒 Ca đã bắt đầu (Tự động khóa)
            </button>
          ) : isFilled ? (
            <button className="outlineBtn" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }}>
              🔒 Đã đủ người (Đã khóa tin)
            </button>
          ) : (
            <button className="primaryBtn large" onClick={apply} disabled={applied}>
              {applied ? 'Đã ứng tuyển' : 'Ứng tuyển ngay'} {!applied && <Icon name="arrow" size={16} />}
            </button>
          )}
        </div>
      </div>

      {previewImage && (
        <div
          className="overlay"
          onClick={() => setPreviewImage(null)}
          style={{
            zIndex: 1200,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            style={{
              position: 'relative',
              maxWidth: '90vw',
              maxHeight: '90vh',
              background: '#fff',
              padding: 16,
              borderRadius: 16,
              textAlign: 'center',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
                paddingBottom: 8,
                borderBottom: '1px solid #f1f5f9',
                gap: 12
              }}
            >
              <span style={{ fontWeight: 600, color: '#334155', fontSize: 14 }}>
                Ảnh đại diện / Cơ sở của {job.company || 'Nhà tuyển dụng'}
              </span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                style={{
                  border: 'none',
                  background: '#f1f5f9',
                  borderRadius: '50%',
                  width: 28,
                  height: 28,
                  cursor: 'pointer',
                  fontWeight: 700
                }}
              >
                ✕
              </button>
            </div>
            <img
              src={previewImage}
              alt="Ảnh đại diện NTD"
              style={{
                maxWidth: '85vw',
                maxHeight: '70vh',
                objectFit: 'contain',
                borderRadius: 8,
                display: 'block',
                margin: '0 auto'
              }}
            />
            <div style={{ marginTop: 10, fontSize: 12, color: '#64748b' }}>
              Nhấp vùng ngoài hoặc nút ✕ để đóng
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default JobModal;
