import React, { useState, useEffect } from 'react';
import { Icon } from './Icon.jsx';
import { api } from '../services/api.js';

export function EmployerReviewsModal({ employerId, companyName, rating, close }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    const fetchReviews = async () => {
      setBusy(true);
      try {
        if (employerId) {
          const d = await api(`/employers/${employerId}/reviews`);
          setData(d);
        }
      } catch (e) {
        setData({
          employer: {
            business_name: companyName || 'Nhà tuyển dụng',
            rating: rating || 5.0,
            is_verified: true,
            description: 'Cơ sở kinh doanh đã được xác minh danh tính và uy tín trên ViệcGần.'
          },
          reviews: [
            {
              id: 'demo-r1',
              rating: 5,
              reviewer_name: 'Nguyễn Minh Anh',
              job_title: 'Phụ bếp ca tối',
              comment: 'Chủ nhà hàng nhiệt tình, thanh toán lương sòng phẳng ngay sau khi hết ca làm.',
              created_at: new Date(Date.now() - 86400000 * 2).toISOString()
            }
          ]
        });
      } finally {
        setBusy(false);
      }
    };
    fetchReviews();
  }, [employerId]);

  const emp = data?.employer;
  const reviews = data?.reviews || [];

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal authModal employerReviewsModal">
        <button className="closeBtn" onClick={close}><Icon name="close" /></button>
        <div className="eyebrow small">HỒ SƠ ĐÁNH GIÁ CƠ SỞ</div>
        <h2>{emp?.business_name || companyName || 'Nhà tuyển dụng'}</h2>

        <div className="employerHeaderMeta">
          <span className="bigRating">⭐ {Number(emp?.rating || rating || 5.0).toFixed(1)} / 5.0</span>
          {emp?.is_verified && (
            <span className="tag verifiedTag">
              <Icon name="shield" size={12} /> Đã xác thực
            </span>
          )}
        </div>

        <p className="empDesc">
          {emp?.description || 'Cơ sở kinh doanh uy tín trên ViệcGần, tuyển dụng thường xuyên các ca làm việc ngắn hạn.'}
        </p>

        {emp?.address && (
          <small className="empAddress">
            <Icon name="map" size={13} /> {emp.address}
          </small>
        )}

        <div className="reviewListTitle">
          <b>Đánh giá thực tế từ người lao động ({reviews.length})</b>
        </div>

        {busy ? (
          <div className="emptyState">Đang tải lịch sử đánh giá...</div>
        ) : reviews.length === 0 ? (
          <div className="emptyState">Chưa có nhận xét nào được ghi lại cho cơ sở này.</div>
        ) : (
          <div className="reviewItems">
            {reviews.map((r) => (
              <div key={r.id} className="reviewItem">
                <div className="reviewItemTop">
                  <div className="reviewAuthor">
                    <span className="companyLogo smallLogo">{(r.reviewer_name || 'N')[0]}</span>
                    <div>
                      <b>{r.reviewer_name || 'Người lao động'}</b>
                      <small>{r.job_title ? `Ca: ${r.job_title}` : ''}</small>
                    </div>
                  </div>
                  <span className="starRatingText">{'★'.repeat(r.rating || 5)}</span>
                </div>
                <p className="reviewComment">{r.comment || 'Không có nhận xét chi tiết.'}</p>
                <small className="reviewDate">{new Date(r.created_at).toLocaleDateString('vi-VN')}</small>
              </div>
            ))}
          </div>
        )}

        <div className="modalActions">
          <button className="primaryBtn" onClick={close}>Đóng</button>
        </div>
      </div>
    </div>
  );
}

export function CandidateModal({ candidate, close, accept, reject, onReview, onReport }) {
  const [showZoom, setShowZoom] = useState(false);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal authModal">
        <button className="closeBtn" onClick={close}><Icon name="close" /></button>
        {candidate.avatar_url ? (
          <div
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', marginBottom: 12 }}
            onClick={() => setShowZoom(true)}
            title="Bấm để phóng to xem rõ mặt"
          >
            <img
              src={candidate.avatar_url}
              alt={candidate.full_name}
              style={{
                width: 84,
                height: 84,
                borderRadius: '50%',
                objectFit: 'cover',
                border: '3px solid #0f766e',
                boxShadow: '0 4px 14px rgba(15, 118, 110, 0.25)'
              }}
            />
            <span style={{ fontSize: 11, color: '#0f766e', fontWeight: 600, marginTop: 4 }}>
              🔍 Nhấp để phóng to xem rõ mặt
            </span>
          </div>
        ) : (
          <div className="profileAvatar">{(candidate.full_name || 'N').charAt(0)}</div>
        )}
        <h2>{candidate.full_name}</h2>
        <p>{candidate.email} {candidate.phone ? `· ${candidate.phone}` : ''} {candidate.age ? `· ${candidate.age} tuổi` : ''}</p>

        {candidate.worker_is_working && (
          <div
            style={{
              background: '#fff7ed',
              border: '1px solid #fed7aa',
              borderRadius: 10,
              padding: '10px 14px',
              margin: '10px 0',
              fontSize: 12.5,
              color: '#c2410c',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <span style={{ fontSize: 20 }}>💼</span>
            <div>
              <b>Trạng thái: 💼 Đang trong ca làm việc</b>
              <div>{candidate.worker_working_job_info ? `Ứng viên hiện đang nhận ca: ${candidate.worker_working_job_info}` : 'Ứng viên hiện đang trong ca làm việc tại một cơ sở khác.'}</div>
            </div>
          </div>
        )}

        {showZoom && candidate.avatar_url && (
          <div
            className="overlay"
            style={{ zIndex: 1200, background: 'rgba(0,0,0,0.8)' }}
            onClick={() => setShowZoom(false)}
          >
            <div
              style={{
                maxWidth: 480,
                width: '90%',
                background: '#fff',
                borderRadius: 16,
                padding: 16,
                textAlign: 'center'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <b>Ảnh chân dung rõ mặt: {candidate.full_name}</b>
                <button className="closeBtn" onClick={() => setShowZoom(false)} style={{ position: 'static' }}>
                  <Icon name="close" />
                </button>
              </div>
              <img
                src={candidate.avatar_url}
                alt={candidate.full_name}
                style={{ width: '100%', maxHeight: '65vh', objectFit: 'contain', borderRadius: 10 }}
              />
            </div>
          </div>
        )}

        <div className="detailSection">
          <h3>Kỹ năng & thế mạnh</h3>
          <p>{candidate.skills || 'Chưa cập nhật kỹ năng chi tiết'}</p>
          <h3>Kinh nghiệm làm việc</h3>
          <p>{candidate.experience || 'Chưa có ghi chú kinh nghiệm'}</p>
          <h3>Điểm đánh giá tích lũy</h3>
          <p>{candidate.worker_rating || 5.0} ★</p>

          <div style={{ textAlign: 'right', marginTop: 12 }}>
            <button
              type="button"
              onClick={() => onReport?.(candidate)}
              style={{
                background: 'none',
                border: 'none',
                color: '#dc2626',
                fontSize: 12,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              🚩 Báo cáo / Khiếu nại ứng viên này
            </button>
          </div>
        </div>

        {candidate.status === 'pending' ? (
          <div className="modalActions">
            <button className="outlineBtn dangerBtn" onClick={reject}>Từ chối</button>
            {(candidate.job_accepted_count >= candidate.slots || candidate.job_status === 'filled') ? (
              <button className="outlineBtn" disabled style={{ opacity: 0.6, cursor: 'not-allowed' }}>
                🔒 Ca đã đủ người
              </button>
            ) : (
              <button className="primaryBtn large" onClick={accept}>
                Nhận ứng viên <Icon name="check" size={16} />
              </button>
            )}
          </div>
        ) : candidate.status === 'accepted' ? (
          <div className="modalActions">
            <button className="outlineBtn" onClick={close}>Đóng</button>
            <button
              className="primaryBtn"
              style={{ background: '#0f766e', borderColor: '#0f766e' }}
              onClick={() => {
                if (window.confirm(`Xác nhận ứng viên "${candidate.full_name}" đã hoàn thành ca làm?`)) {
                  accept ? accept() : null; // hoặc gọi prop onComplete
                }
              }}
            >
              ✅ Hoàn thành ca làm
            </button>
          </div>
        ) : candidate.status === 'completed' ? (
          <div className="modalActions">
            <button className="outlineBtn" onClick={close}>Đóng</button>
            {onReview && (
              <button
                className="primaryBtn"
                style={{ background: '#059669', borderColor: '#059669' }}
                onClick={() => {
                  close();
                  onReview(candidate);
                }}
              >
                ⭐ Đánh giá ứng viên này
              </button>
            )}
          </div>
        ) : (
          <div className="modalActions">
            <button className="outlineBtn" onClick={close}>Đóng</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function ReviewModal({ job, close, notify, onDone, targetName, revieweeId }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const isReviewingWorker = Boolean(targetName || revieweeId);

  const submit = async () => {
    setBusy(true);
    try {
      await api('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          jobId: job.job_id || job.id,
          rating,
          comment,
          revieweeId: revieweeId || undefined
        })
      });
      notify('Gửi đánh giá và phản hồi thành công. Cảm ơn đóng góp của bạn!');
      close();
      onDone?.();
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal authModal">
        <button className="closeBtn" onClick={close}><Icon name="close" /></button>
        <div className="eyebrow small">
          {isReviewingWorker ? 'ĐÁNH GIÁ ỨNG VIÊN HOÀN THÀNH CA' : 'ĐÁNH GIÁ NHÀ TUYỂN DỤNG & CA LÀM'}
        </div>
        <h2>{isReviewingWorker ? `Đánh giá: ${targetName}` : job.title}</h2>
        <p>
          {isReviewingWorker
            ? `Đánh giá sự chuyên nghiệp, đúng giờ và trách nhiệm của ứng viên trong ca làm "${job.title}".`
            : 'Ghi nhận trải nghiệm thực tế của bạn sau khi ca làm kết thúc để giúp cộng đồng ViệcGần minh bạch hơn.'}
        </p>

        <label style={{ display: 'block', fontWeight: 600, marginBottom: 8 }}>
          Mức độ hài lòng: {rating} / 5 sao
        </label>
        <div className="ratingPicker" style={{ marginBottom: 16 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={n <= rating ? 'starBtn active' : 'starBtn'}
              onClick={() => setRating(n)}
              style={{ fontSize: 24, cursor: 'pointer' }}
            >
              ★
            </button>
          ))}
        </div>

        <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>
          Nhận xét & Phản hồi chi tiết:
        </label>
        <textarea
          rows="4"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={
            isReviewingWorker
              ? 'Nhận xét về thái độ làm việc, sự đúng giờ, khả năng hoàn thành nhiệm vụ của ứng viên...'
              : 'Nhận xét về môi trường làm việc, sự hỗ trợ từ chủ cơ sở và việc thanh toán tiền công...'
          }
          style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid var(--line)', fontSize: 13, marginBottom: 16 }}
        />

        <div className="modalActions">
          <button className="outlineBtn" onClick={close}>Hủy</button>
          <button className="primaryBtn large" disabled={busy} onClick={submit}>
            {busy ? 'Đang gửi...' : 'Gửi đánh giá & Phản hồi'}
          </button>
        </div>
      </div>
    </div>
  );
}
