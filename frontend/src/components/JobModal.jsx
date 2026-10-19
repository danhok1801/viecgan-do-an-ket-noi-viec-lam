import React from 'react';
import { Icon } from './Icon.jsx';
import { formatMoney, formatDistance } from '../services/api.js';
import JobLocationMapPreview from './JobLocationMapPreview.jsx';
import ReportModal from './ReportModal.jsx';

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
  const [showReportModal, setShowReportModal] = React.useState(false);
  const isFilled = job.status === 'filled' || (job.slots && (job.acceptedCount >= job.slots));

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
        </div>

        <h2>{job.title}</h2>
        <div className="companyReviewLine">
          <p className="company">{job.company} · {job.rating} ★</p>
          <button
            type="button"
            className="textBtn seeReviewsBtn"
            onClick={() => onViewEmployerReviews?.(job)}
          >
            Xem đánh giá cơ sở ({job.rating}★)
          </button>
        </div>

        <div className="detailGrid">
          <div>
            <span>Thu nhập</span>
            <b>{formatMoney(job.pay)} / ca</b>
          </div>
          <div>
            <span>Thời gian</span>
            <b>{job.shift}</b>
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
            <a
              href={job.mapUrl || buildGoogleMapsUrl(job.latitude, job.longitude, job.location)}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: 11, color: 'var(--brand, #0f766e)', textDecoration: 'none', fontWeight: 600 }}
            >
              Mở trên Google Maps ↗
            </a>
          </div>
          <JobLocationMapPreview job={job} workerCoords={workerCoords} />
        </div>

        <div className="detailSection">
          <h3>Mô tả công việc</h3>
          <p>{job.desc}</p>
        </div>

        {/* Cảnh báo nếu đang có ca làm dở dang */}
        {hasActiveJob && (
          <div
            style={{
              background: '#fef3c7',
              border: '1px solid #f59e0b',
              borderRadius: 10,
              padding: '12px 14px',
              margin: '14px 0',
              fontSize: 13,
              color: '#92400e',
              lineHeight: 1.5
            }}
          >
            <b>⚠️ Lưu ý tránh nhận nhiều việc:</b>
            <div>
              Bạn đang có ca làm <b>"{activeJobTitle}"</b> chưa hoàn thành. Theo quy định, bạn cần hoàn thành ca làm hiện tại và được Nhà tuyển dụng bấm xác nhận hoàn thành trước khi ứng tuyển việc mới.
            </div>
          </div>
        )}

        {/* Thông báo nếu việc đã đủ người */}
        {isFilled && (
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
        )}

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

          <div style={{ marginTop: 10, textAlign: 'right' }}>
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              style={{
                background: 'none',
                border: 'none',
                color: '#dc2626',
                fontSize: 12,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '4px 6px'
              }}
            >
              🚩 Báo cáo tin vi phạm / Khiếu nại NTD
            </button>
          </div>
        </div>

        <div className="modalActions">
          <button className="outlineBtn" onClick={close}>Để sau</button>

          {isFilled ? (
            <button className="outlineBtn" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }}>
              🔒 Đã đủ người (Đã khóa tin)
            </button>
          ) : hasActiveJob ? (
            <button className="outlineBtn" disabled style={{ opacity: 0.7, color: '#b45309', borderColor: '#f59e0b', cursor: 'not-allowed' }}>
              Đang có ca làm dở dang
            </button>
          ) : (
            <button className="primaryBtn large" onClick={apply} disabled={applied}>
              {applied ? 'Đã ứng tuyển' : 'Ứng tuyển ngay'} {!applied && <Icon name="arrow" size={16} />}
            </button>
          )}
        </div>
      </div>

      {showReportModal && (
        <ReportModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          jobId={job.id}
          jobTitle={job.title}
          targetUserId={job.employer_id || null}
          targetName={job.company || 'Nhà tuyển dụng'}
        />
      )}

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
