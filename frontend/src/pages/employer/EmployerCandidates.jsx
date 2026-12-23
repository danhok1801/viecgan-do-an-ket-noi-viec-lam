import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, toJob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import { CandidateModal, ReviewModal } from '../../components/Modals';
import ReportModal from '../../components/ReportModal';
import ReputationBadge from '../../components/ReputationBadge';

export default function EmployerCandidates() {
  const { notify } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedJobId = searchParams.get('jobId') ? Number(searchParams.get('jobId')) : null;

  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [busy, setBusy] = useState(true);
  const [candidate, setCandidate] = useState(null);
  const [reviewCandidate, setReviewCandidate] = useState(null);
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [onlyGoodReputation, setOnlyGoodReputation] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [previewTitle, setPreviewTitle] = useState('');
  const [reportCandidate, setReportCandidate] = useState(null);

  // State cho Modal Báo vắng mặt (No-show)
  const [noShowTarget, setNoShowTarget] = useState(null);
  const [noShowReason, setNoShowReason] = useState('');
  const [noShowBusy, setNoShowBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const [a, j] = await Promise.all([
        api('/employer/applications'),
        api('/employer/jobs')
      ]);
      setApplications(a.applications || []);
      setJobs((j.jobs || []).map(toJob));
    } catch (e) {
      notify?.(e.message || 'Lỗi khi tải danh sách ứng viên.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (id, status) => {
    try {
      await api(`/applications/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      notify?.(status === 'accepted' ? 'Đã nhận ứng viên vào ca làm việc!' : status === 'completed' ? 'Đã xác nhận hoàn thành ca làm và cộng điểm uy tín!' : 'Đã cập nhật trạng thái đơn.');
      await load();
    } catch (e) {
      notify?.(e.message);
    }
  };

  const handleReportNoShow = async (e) => {
    e.preventDefault();
    if (!noShowTarget) return;
    setNoShowBusy(true);
    try {
      const res = await api(`/applications/${noShowTarget.id}/no-show`, {
        method: 'POST',
        body: JSON.stringify({ reason: noShowReason.trim() })
      });
      notify?.(res.message || 'Đã gửi báo vắng mặt thành công. Ứng viên có 24h để phản hồi.');
      setNoShowTarget(null);
      await load();
    } catch (err) {
      notify?.(err.message || 'Không thể báo vắng mặt.');
    } finally {
      setNoShowBusy(false);
    }
  };

  const filteredCandidates = applications.filter((a) => {
    if (selectedJobId && a.job_id !== selectedJobId) return false;
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (onlyGoodReputation && a.worker_reputation_level !== 'gioi') return false;
    return true;
  });

  const selectedJobObj = jobs.find((j) => j.id === selectedJobId);

  return (
    <div className="container page" style={{ paddingTop: 20 }}>
      <div className="dashboardHead">
        <div>
          <div className="eyebrow small">QUẢN LÝ ỨNG VIÊN</div>
          <h1>
            {selectedJobObj ? `Ứng viên: ${selectedJobObj.title}` : 'Tất cả ứng viên đã nộp đơn'}
          </h1>
          <p>Duyệt hoặc từ chối hồ sơ ngay trên từng dòng, phản hồi nhanh chóng.</p>
        </div>

        {selectedJobId && (
          <button
            className="outlineBtn"
            onClick={() => setSearchParams({})}
          >
            ← Xem ứng viên tất cả các tin
          </button>
        )}
      </div>

      {/* Thông báo tiến độ & Tự động khóa nếu đủ số lượng tuyển */}
      {selectedJobObj && (() => {
        const accCount = applications.filter((a) => a.job_id === selectedJobObj.id && a.status === 'accepted').length;
        const isFilled = accCount >= (selectedJobObj.slots || 1) || selectedJobObj.status === 'filled';
        return (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 10,
              background: isFilled ? '#fef2f2' : '#f0fdfa',
              border: `1px solid ${isFilled ? '#fecaca' : '#ccfbf1'}`,
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap'
            }}
          >
            <div style={{ fontSize: 13, color: isFilled ? '#991b1b' : '#0f766e', fontWeight: 600 }}>
              {isFilled ? '🔒' : '👥'} Tiến độ tuyển dụng: <b>{accCount}/{selectedJobObj.slots || 1} người</b>
              {isFilled ? (
                <span style={{ color: '#b91c1c', fontWeight: 700, marginLeft: 8 }}>
                  — Đã nhận đủ số lượng cần tuyển. Toàn bộ các ứng viên còn lại đã được tự động khóa / từ chối nhận.
                </span>
              ) : (
                <span style={{ color: '#047857', marginLeft: 8 }}>
                  — Đang mở nhận thêm {(selectedJobObj.slots || 1) - accCount} ứng viên nữa cho ca này.
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* Bộ lọc theo tin tuyển dụng & Trạng thái */}
      <div
        style={{
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap',
          alignItems: 'center',
          marginBottom: 16
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 600 }}>Theo tin:</span>
          <select
            value={selectedJobId || ''}
            onChange={(e) => {
              if (e.target.value) setSearchParams({ jobId: e.target.value });
              else setSearchParams({});
            }}
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid var(--line)',
              fontSize: 13,
              background: '#fff'
            }}
          >
            <option value="">Tất cả tin tuyển dụng</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title} ({applications.filter((a) => a.job_id === j.id).length})
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 600 }}>Trạng thái:</span>
          <div className="adminTabs" style={{ margin: 0 }}>
            <button
              type="button"
              className={statusFilter === 'all' ? 'selected' : ''}
              onClick={() => setStatusFilter('all')}
              style={{ padding: '6px 12px', fontSize: 12 }}
            >
              Tất cả
            </button>
            <button
              type="button"
              className={statusFilter === 'pending' ? 'selected' : ''}
              onClick={() => setStatusFilter('pending')}
              style={{ padding: '6px 12px', fontSize: 12 }}
            >
              Đang chờ
            </button>
            <button
              type="button"
              className={statusFilter === 'accepted' ? 'selected' : ''}
              onClick={() => setStatusFilter('accepted')}
              style={{ padding: '6px 12px', fontSize: 12 }}
            >
              Đang làm việc
            </button>
            <button
              type="button"
              className={statusFilter === 'completed' ? 'selected' : ''}
              onClick={() => setStatusFilter('completed')}
              style={{ padding: '6px 12px', fontSize: 12 }}
            >
              Hoàn thành ca
            </button>
            <button
              type="button"
              className={statusFilter === 'rejected' ? 'selected' : ''}
              onClick={() => setStatusFilter('rejected')}
              style={{ padding: '6px 12px', fontSize: 12 }}
            >
              Từ chối
            </button>
          </div>
        </div>

        {/* Nút lọc ứng viên Giỏi (BR-REP-01/02) */}
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            cursor: 'pointer',
            background: onlyGoodReputation ? '#ecfdf5' : '#f8fafc',
            border: `1px solid ${onlyGoodReputation ? '#10b981' : '#cbd5e1'}`,
            padding: '6px 14px',
            borderRadius: 8,
            color: onlyGoodReputation ? '#047857' : '#475569',
            fontWeight: 600,
            transition: 'all 0.2s'
          }}
        >
          <input
            type="checkbox"
            checked={onlyGoodReputation}
            onChange={(e) => setOnlyGoodReputation(e.target.checked)}
            style={{ accentColor: '#059669' }}
          />
          🛡️ Chỉ ứng viên Giỏi (≥ 70 điểm)
        </label>
      </div>

      {/* Danh sách ứng viên */}
      <div className="panel">
        {busy ? (
          <div className="emptyState">
            <div className="loadingBar" />
            <p>Đang tải danh sách hồ sơ ứng viên...</p>
          </div>
        ) : filteredCandidates.length === 0 ? (
          <div className="emptyState" style={{ padding: '40px 16px' }}>
            <span style={{ fontSize: 32 }}>👥</span>
            <b>Chưa có ứng viên nào phù hợp với bộ lọc.</b>
            <p>Ứng viên nộp đơn ứng tuyển sẽ hiển thị tại đây.</p>
          </div>
        ) : (
          filteredCandidates.map((a) => (
            <React.Fragment key={a.id}>
              <div
                className="candidate"
                style={{
                  padding: '16px 0',
                  borderBottom: '1px solid var(--line)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16
                }}
              >
                {a.avatar_url ? (
                  <div
                    style={{ position: 'relative', cursor: 'pointer', flexShrink: 0 }}
                    onClick={() => {
                      setPreviewImage(a.avatar_url);
                      setPreviewTitle(a.full_name);
                    }}
                    title="Nhấp vào để phóng to xem rõ mặt ứng viên"
                  >
                    <img
                      src={a.avatar_url}
                      alt={a.full_name}
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '2px solid #0f766e',
                        boxShadow: '0 2px 8px rgba(15, 118, 110, 0.2)'
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        bottom: -2,
                        right: -2,
                        background: '#0f766e',
                        color: '#fff',
                        fontSize: 10,
                        borderRadius: '50%',
                        width: 18,
                        height: 18,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                      }}
                      title="Phóng to ảnh"
                    >
                      🔍
                    </span>
                  </div>
                ) : (
                  <div className="profileAvatar" style={{ width: 52, height: 52, fontSize: 18, margin: 0, flexShrink: 0 }}>
                    {(a.full_name || 'N').charAt(0)}
                  </div>
                )}

                <div className="candidateInfo" style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <b style={{ fontSize: 15 }}>{a.full_name}</b>
                    {a.worker_reputation_score !== null && a.worker_reputation_score !== undefined ? (
                      <ReputationBadge
                        score={a.worker_reputation_score}
                        level={a.worker_reputation_level}
                        isNew={Number(a.worker_completed_jobs_count || 0) < 3}
                        size="sm"
                      />
                    ) : (
                      <span className="tag" style={{ fontSize: 11, background: '#f1f5f9', color: '#64748b' }}>Chưa duyệt CCCD</span>
                    )}

                    {a.worker_reputation_level === 'yeu' && (
                      <span style={{ fontSize: 11, color: '#b91c1c', background: '#fee2e2', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
                        ⚠️ Uy tín Yếu
                      </span>
                    )}

                    {a.is_verified && (
                      <span className="tag verifiedTag" style={{ fontSize: 11 }}>
                        <Icon name="shield" size={12} /> Đã xác thực CCCD
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 13, color: '#475569', marginTop: 2, display: 'block' }}>
                    Tin ứng tuyển: <b>{a.title}</b>
                  </span>
                  <small style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2, display: 'block' }}>
                    SĐT: <b>{a.phone || 'Chưa cập nhật'}</b> {a.age ? `· ${a.age} tuổi ` : ''}· {a.skills || 'Kỹ năng chưa cập nhật'} · {a.worker_rating || 5.0} ★ · {a.worker_completed_jobs_count || 0} ca hoàn thành
                  </small>
                </div>

                {/* Trạng thái hiện tại: Khi nhận (accepted) hoặc đang làm ở NTD khác thì chỉ hiện duy nhất 💼 Đang trong ca làm việc */}
                <span
                  className={`status ${
                    a.status === 'completed'
                      ? 'open'
                      : a.status === 'accepted' || (a.status === 'pending' && a.worker_is_working)
                      ? 'open'
                      : a.status === 'pending'
                      ? 'pending'
                      : a.status === 'no_show_pending'
                      ? 'pending'
                      : 'danger'
                  }`}
                  style={{
                    fontSize: 12,
                    whiteSpace: 'nowrap',
                    ...(a.status === 'accepted' || (a.status === 'pending' && a.worker_is_working)
                      ? { background: '#fff7ed', color: '#c2410c', border: '1px solid #fed7aa', fontWeight: 700 }
                      : {})
                  }}
                  title={a.worker_working_job_info ? `Đang trong ca làm việc: ${a.worker_working_job_info}` : ''}
                >
                  {a.status === 'accepted' || (a.status === 'pending' && a.worker_is_working)
                    ? '💼 Đang trong ca làm việc'
                    : a.status === 'pending'
                    ? 'Đang chờ duyệt'
                    : a.status === 'completed'
                    ? 'Đã hoàn thành'
                    : a.status === 'no_show_pending'
                    ? '⏳ Chờ phản hồi vắng'
                    : a.status === 'no_show'
                    ? '🚫 Vắng mặt / Bùng ca'
                    : a.note || a.status}
                </span>

                {/* Action ngay trên dòng */}
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  {/* Trường hợp 1: NTD hiện tại đã nhận ứng viên này (status = 'accepted')
                      -> Chỉ hiển thị nút Hoàn thành ca. KHÔNG hiện nhận, từ chối, khiếu nại, xem chi tiết */}
                  {a.status === 'accepted' && (
                    <button
                      className="miniBtn"
                      style={{ background: '#0f766e', color: '#fff', fontWeight: 700, padding: '8px 16px', fontSize: 13 }}
                      onClick={() => {
                        if (window.confirm(`Xác nhận ứng viên "${a.full_name}" đã hoàn thành ca làm việc "${a.title}"? Thao tác này sẽ kết thúc ca và mở lại các mục đánh giá, khiếu nại và xem chi tiết.`)) {
                          act(a.id, 'completed');
                        }
                      }}
                      title="Xác nhận người lao động đã làm xong ca"
                    >
                      ✅ Hoàn thành ca
                    </button>
                  )}

                  {/* Trường hợp 2: Ứng viên đang chờ duyệt ở NTD hiện tại nhưng ĐANG LÀM VIỆC ở NTD khác (status = 'pending' && worker_is_working)
                      -> Trạng thái đã thể hiện 💼 Đang trong ca làm việc, ở cột thao tác hiển thị ghi chú nhẹ nhàng */}
                  {a.status === 'pending' && a.worker_is_working && (
                    <span
                      style={{
                        fontSize: 12,
                        color: '#94a3b8',
                        padding: '6px 8px',
                        fontStyle: 'italic'
                      }}
                      title={a.worker_working_job_info ? `Ứng viên đang nhận ca: ${a.worker_working_job_info}` : 'Đang làm việc tại cơ sở khác'}
                    >
                      (Đang làm ca khác)
                    </span>
                  )}

                  {/* Trường hợp 3: Ứng viên đang chờ duyệt bình thường (status = 'pending' && !worker_is_working) */}
                  {a.status === 'pending' && !a.worker_is_working && (
                    <>
                      {(a.job_accepted_count >= a.slots || a.job_status === 'filled') ? (
                        <span
                          style={{
                            fontSize: 12,
                            color: '#94a3b8',
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            padding: '6px 10px',
                            borderRadius: 6,
                            fontWeight: 600
                          }}
                        >
                          🔒 Ca đã đủ người
                        </span>
                      ) : (
                        <button
                          className="miniBtn"
                          style={{ background: '#ecfdf5', color: '#047857', padding: '8px 12px' }}
                          onClick={() => act(a.id, 'accepted')}
                        >
                          Duyệt nhận
                        </button>
                      )}
                      <button
                        className="miniBtn dangerBtn"
                        style={{ padding: '8px 12px' }}
                        onClick={() => act(a.id, 'rejected')}
                      >
                        Từ chối
                      </button>
                      <button
                        className="outlineBtn"
                        style={{ fontSize: 12, padding: '7px 11px' }}
                        onClick={() => setCandidate(a)}
                      >
                        Xem chi tiết
                      </button>
                    </>
                  )}

                  {/* Trường hợp 4: Khi ĐÃ HOÀN THÀNH CA (status = 'completed') -> Mới hiện lại Đánh giá, Khiếu nại, Xem chi tiết */}
                  {(a.status === 'completed' || a.job_status === 'completed') && (
                    <>
                      {!a.my_rating_for_worker && (
                        <button
                          className="miniBtn"
                          style={{ background: '#ecfdf5', color: '#047857', padding: '8px 12px' }}
                          onClick={() => setReviewCandidate(a)}
                        >
                          ⭐ Đánh giá
                        </button>
                      )}
                      <button
                        type="button"
                        className="miniBtn"
                        style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', padding: '7px 11px' }}
                        onClick={() => setReportCandidate(a)}
                        title="Khiếu nại ứng viên (bùng ca, gian lận, phá hoại...)"
                      >
                        🚩 Khiếu nại
                      </button>
                      <button
                        className="outlineBtn"
                        style={{ fontSize: 12, padding: '7px 11px' }}
                        onClick={() => setCandidate(a)}
                      >
                        Xem chi tiết
                      </button>
                    </>
                  )}

                  {/* Trường hợp 5: Đã từ chối hoặc các trạng thái khác (rejected, no_show) */}
                  {(a.status === 'rejected' || a.status === 'no_show') && (
                    <button
                      className="outlineBtn"
                      style={{ fontSize: 12, padding: '7px 11px' }}
                      onClick={() => setCandidate(a)}
                    >
                      Xem chi tiết
                    </button>
                  )}
                </div>
              </div>

            {/* KHỐI HIỂN THỊ ĐÁNH GIÁ 2 CHIỀU CỦA ỨNG VIÊN & NHÀ TUYỂN DỤNG */}
            {(a.status === 'completed' || a.job_status === 'completed') && (
              <div
                style={{
                  margin: '-4px 0 16px 64px',
                  padding: '10px 14px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  fontSize: 13,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6
                }}
              >
                {/* Ứng viên đánh giá về cơ sở */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                  <span>👷‍♂️</span>
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>Ứng viên nhận xét về ca làm: </span>
                    {a.worker_rating_for_job ? (
                      <span>
                        <b style={{ color: '#f59e0b', marginLeft: 4 }}>
                          {'★'.repeat(a.worker_rating_for_job)}{'☆'.repeat(5 - a.worker_rating_for_job)} ({a.worker_rating_for_job}★)
                        </b>
                        <div style={{ color: '#334155', fontStyle: 'italic', marginTop: 2 }}>
                          "{a.worker_comment_for_job || 'Không có lời nhắn chi tiết.'}"
                        </div>
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>
                        (Ứng viên chưa gửi đánh giá cho ca làm việc này)
                      </span>
                    )}
                  </div>
                </div>

                {/* Nhà tuyển dụng đánh giá ứng viên */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, borderTop: '1px dashed #cbd5e1', paddingTop: 6 }}>
                  <span>🏢</span>
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 600, color: '#0f172a' }}>Bạn đã đánh giá ứng viên: </span>
                    {a.my_rating_for_worker ? (
                      <span>
                        <b style={{ color: '#f59e0b', marginLeft: 4 }}>
                          {'★'.repeat(a.my_rating_for_worker)}{'☆'.repeat(5 - a.my_rating_for_worker)} ({a.my_rating_for_worker}★)
                        </b>
                        <div style={{ color: '#334155', fontStyle: 'italic', marginTop: 2 }}>
                          "{a.my_comment_for_worker || 'Không có lời nhắn chi tiết.'}"
                        </div>
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>
                        (Bạn chưa gửi nhận xét cho ứng viên này)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </React.Fragment>
          ))
        )}
      </div>

      {candidate && (
        <CandidateModal
          candidate={candidate}
          close={() => setCandidate(null)}
          accept={() => {
            if (candidate.status === 'accepted') {
              act(candidate.id, 'completed');
            } else {
              act(candidate.id, 'accepted');
            }
            setCandidate(null);
          }}
          reject={() => {
            act(candidate.id, 'rejected');
            setCandidate(null);
          }}
          onReview={(c) => {
            setCandidate(null);
            setReviewCandidate(c);
          }}
          onReport={(c) => {
            setCandidate(null);
            setReportCandidate(c);
          }}
        />
      )}

      {reviewCandidate && (
        <ReviewModal
          job={{ id: reviewCandidate.job_id, title: reviewCandidate.title }}
          targetName={reviewCandidate.full_name}
          revieweeId={reviewCandidate.worker_id}
          close={() => setReviewCandidate(null)}
          notify={notify}
          onDone={load}
        />
      )}

      {/* Modal phóng to ảnh đại diện rõ nét */}
      {previewImage && (
        <div
          className="overlay"
          onClick={() => setPreviewImage(null)}
          style={{ zIndex: 1200, background: 'rgba(0,0,0,0.8)' }}
        >
          <div
            style={{
              position: 'relative',
              maxWidth: 480,
              width: '90%',
              background: '#fff',
              borderRadius: 16,
              overflow: 'hidden',
              padding: 20,
              textAlign: 'center',
              boxShadow: '0 20px 40px rgba(0,0,0,0.3)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <b style={{ fontSize: 16, color: '#0f172a' }}>
                👤 Ảnh đại diện ứng viên: {previewTitle}
              </b>
              <button
                className="closeBtn"
                onClick={() => setPreviewImage(null)}
                style={{ position: 'static' }}
              >
                <Icon name="close" />
              </button>
            </div>
            <div style={{ maxHeight: '65vh', overflow: 'hidden', borderRadius: 12, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
              <img
                src={previewImage}
                alt="Ảnh chân dung ứng viên"
                style={{ width: '100%', height: 'auto', maxHeight: '65vh', objectFit: 'contain', display: 'block' }}
              />
            </div>
            <small style={{ color: '#0f766e', fontSize: 12, marginTop: 10, display: 'block', fontWeight: 600 }}>
              ✓ Ảnh chân dung áo có cổ đã đối chiếu khớp với Căn cước công dân
            </small>
          </div>
        </div>
      )}

      {reportCandidate && (
        <ReportModal
          isOpen={!!reportCandidate}
          onClose={() => setReportCandidate(null)}
          jobId={reportCandidate.job_id}
          jobTitle={reportCandidate.title}
          targetUserId={reportCandidate.worker_id || null}
          targetName={reportCandidate.full_name || 'Ứng viên'}
          targetPhone={reportCandidate.phone || ''}
          targetEmail={reportCandidate.email || ''}
          onSuccess={() => notify('Đã gửi khiếu nại ứng viên đến BQT thành công!')}
        />
      )}

      {/* Modal Báo Vắng Mặt (No-Show) */}
      {noShowTarget && (
        <div className="overlay" onClick={() => setNoShowTarget(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modalHead">
              <div>
                <h2>Báo ứng viên vắng mặt (No-Show)</h2>
                <p>Ứng viên: <b>{noShowTarget.full_name}</b> · Ca: <b>{noShowTarget.title}</b></p>
              </div>
              <button className="iconBtn" onClick={() => setNoShowTarget(null)}>✕</button>
            </div>

            <form onSubmit={handleReportNoShow} style={{ marginTop: 16 }}>
              <div style={{ background: '#fff1f2', border: '1px solid #fecdd3', padding: 14, borderRadius: 10, color: '#9f1239', fontSize: 13, marginBottom: 16 }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>📋 Quy chế uy tín ViệcGần (BR-REP-04):</div>
                <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.5 }}>
                  <li>Chỉ báo sau giờ bắt đầu ca tối thiểu <b>30 phút</b> và trong vòng <b>12 giờ</b>.</li>
                  <li>Ứng viên sẽ có <b>24 giờ</b> để phản hồi (Đồng ý hoặc Khiếu nại).</li>
                  <li>Nếu báo sai sự thật, NTD sẽ bị phạt trừ 10 điểm (BR-REP-12).</li>
                </ul>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Ghi chú chi tiết <span style={{ color: '#e11d48' }}>*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={noShowReason}
                  onChange={(e) => setNoShowReason(e.target.value)}
                  placeholder="Mô tả cụ thể (ví dụ: Đã quá 35 phút từ giờ ca bắt đầu, gọi điện không bắt máy hoặc không đến nơi...)"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14 }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="outlineBtn" onClick={() => setNoShowTarget(null)}>
                  Hủy
                </button>
                <button
                  type="submit"
                  className="primaryBtn"
                  style={{ background: '#e11d48', borderColor: '#be123c' }}
                  disabled={noShowBusy || !noShowReason.trim()}
                >
                  {noShowBusy ? 'Đang gửi...' : 'Xác nhận báo vắng mặt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
