import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api, formatMoney, toJob, buildGoogleMapsUrl, buildDirectionsUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import MapView from '../../components/map/MapView';

export default function EmployerJobs({ onOpenPost, refreshKey }) {
  const { user, notify } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [busy, setBusy] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [inspectingJob, setInspectingJob] = useState(null);
  const [inspectingReviews, setInspectingReviews] = useState([]);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const [j, a] = await Promise.all([
        api('/employer/jobs'),
        api('/employer/applications')
      ]);
      setJobs((j.jobs || []).map(toJob));
      setApplications(a.applications || []);
    } catch (e) {
      notify?.(e.message || 'Không thể tải danh sách tin.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  useEffect(() => {
    if (inspectingJob?.id) {
      api(`/jobs/${inspectingJob.id}/reviews`)
        .then((res) => setInspectingReviews(res.reviews || []))
        .catch(() => setInspectingReviews([]));
    } else {
      setInspectingReviews([]);
    }
  }, [inspectingJob]);

  const isYeu = user?.reputation_level === 'yeu' || (user?.reputation_score !== undefined && user?.reputation_score < 30);
  const openJobsCount = jobs.filter((j) => j.status === 'open').length;
  const isYeuLimitReached = isYeu && openJobsCount >= 1;

  const handleOpenPost = () => {
    if (user?.role === 'employer' && (!user?.is_verified || user?.verification_status !== 'approved')) {
      notify('Tài khoản của bạn đang chờ Admin duyệt hồ sơ (ảnh chân dung áo có cổ & CCCD). Vui lòng đợi xét duyệt trước khi đăng tin!');
      return;
    }
    if (isYeuLimitReached) {
      notify('Theo quy chế uy tín ViệcGần, tài khoản ở mức Yếu (<30 điểm) chỉ được mở tối đa 1 tin tuyển dụng cùng lúc. Vui lòng hoàn thành hoặc đóng tin hiện tại.');
      return;
    }
    onOpenPost?.();
  };

  const handleCompleteJob = async (job) => {
    if (!window.confirm(`Xác nhận hoàn thành ca làm việc "${job.title}"? Thao tác này sẽ đóng ca và chuyển sang bước đánh giá hai chiều.`)) {
      return;
    }
    try {
      await api(`/jobs/${job.id}/complete`, { method: 'POST' });
      notify('Đã xác nhận hoàn thành công việc và kết thúc ca làm.');
      if (inspectingJob?.id === job.id) {
        setInspectingJob((prev) => (prev ? { ...prev, status: 'completed' } : null));
      }
      await load();
    } catch (e) {
      notify(e.message);
    }
  };

  const handleCloseJob = async (job) => {
    if (job?.status === 'completed') {
      notify('Tin tuyển dụng đã hoàn thành, không thể ẩn hoặc đóng tin được nữa.');
      return;
    }
    if (!window.confirm(`Bạn có chắc chắn muốn đóng tin tuyển dụng "${job.title}"?`)) {
      return;
    }
    try {
      await api(`/jobs/${job.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' })
      });
      notify('Đã đóng tin tuyển dụng.');
      if (inspectingJob?.id === job.id) {
        setInspectingJob((prev) => (prev ? { ...prev, status: 'cancelled' } : null));
      }
      await load();
    } catch (e) {
      notify(e.message);
    }
  };

  const filtered = jobs.filter((j) => {
    if (filterStatus === 'all') return true;
    return j.status === filterStatus;
  });

  const isPendingApproval = user?.role === 'employer' && user?.verification_status !== 'approved';

  return (
    <div className="container page" style={{ paddingTop: 20 }}>
      {/* THÔNG BÁO TRẠNG THÁI DUYỆT HỒ SƠ CỦA NHÀ TUYỂN DỤNG */}
      {isPendingApproval && (
        <div
          style={{
            background: user?.verification_status === 'rejected' ? '#fef2f2' : '#fffbeb',
            border: `1px solid ${user?.verification_status === 'rejected' ? '#fecaca' : '#fde68a'}`,
            borderRadius: 12,
            padding: '16px 20px',
            marginBottom: 20,
            display: 'flex',
            gap: 14,
            alignItems: 'center'
          }}
        >
          <span style={{ fontSize: 28 }}>{user?.verification_status === 'rejected' ? '❌' : '⏳'}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: user?.verification_status === 'rejected' ? '#991b1b' : '#92400e', marginBottom: 2 }}>
              {user?.verification_status === 'rejected' ? 'Hồ sơ nhà tuyển dụng chưa được duyệt' : 'Hồ sơ đang chờ Quản trị viên xét duyệt'}
            </div>
            <div style={{ fontSize: 13, color: user?.verification_status === 'rejected' ? '#b91c1c' : '#78350f', lineHeight: 1.5 }}>
              {user?.verification_status === 'rejected'
                ? 'Ảnh chân dung áo có cổ hoặc giấy tờ CCCD của bạn chưa hợp lệ. Vui lòng bấm vào biểu tượng Hỗ trợ ở góc phải để liên hệ Admin giải quyết.'
                : 'Hệ thống đang đối chiếu ảnh chân dung áo có cổ của bạn với thông tin Căn cước công dân (CCCD). Sau khi Admin phê duyệt, tính năng đăng tin tuyển dụng sẽ tự động được mở.'}
            </div>
          </div>
        </div>
      )}

      {isYeuLimitReached && (
        <div
          style={{
            background: '#fff1f2',
            border: '1px solid #fecdd3',
            borderRadius: 12,
            padding: '14px 18px',
            marginBottom: 20,
            display: 'flex',
            gap: 12,
            alignItems: 'center'
          }}
        >
          <span style={{ fontSize: 24 }}>⚠️</span>
          <div style={{ flex: 1, fontSize: 13, color: '#9f1239' }}>
            <div style={{ fontWeight: 700, marginBottom: 2 }}>Giới hạn mở tin tuyển dụng (Mức uy tín Yếu)</div>
            Tài khoản của bạn hiện có điểm uy tín &lt; 30. Theo Quy chế uy tín ViệcGần, bạn chỉ được phép mở tối đa 1 tin tuyển dụng cùng lúc (hiện đang có {openJobsCount} tin đang mở). Vui lòng hoàn thành ca hoặc đóng tin hiện tại trước khi đăng tin mới.
          </div>
        </div>
      )}

      <div className="dashboardHead">
        <div>
          <div className="eyebrow small">QUẢN LÝ TIN ĐĂNG</div>
          <h1>Tin tuyển dụng của cơ sở</h1>
          <p>Danh sách tin tuyển dụng dạng thẻ hình chữ nhật. Bấm vào bất kỳ tin nào để xem đầy đủ chi tiết từng dòng.</p>
        </div>
        <button
          className={`primaryBtn ${isPendingApproval ? 'disabledBtn' : ''}`}
          onClick={handleOpenPost}
          title={isPendingApproval ? 'Tài khoản cần được Admin duyệt trước khi đăng việc' : 'Đăng tin tuyển dụng mới'}
          style={isPendingApproval ? { opacity: 0.7, cursor: 'not-allowed' } : {}}
        >
          <Icon name="plus" size={17} /> Đăng việc mới
        </button>
      </div>

      {/* Tabs lọc trạng thái */}
      <div className="adminTabs" style={{ marginBottom: 20 }}>
        <button
          type="button"
          className={filterStatus === 'all' ? 'selected' : ''}
          onClick={() => setFilterStatus('all')}
        >
          Tất cả ({jobs.length})
        </button>
        <button
          type="button"
          className={filterStatus === 'open' ? 'selected' : ''}
          onClick={() => setFilterStatus('open')}
        >
          Đang tuyển ({jobs.filter((j) => j.status === 'open').length})
        </button>
        <button
          type="button"
          className={filterStatus === 'filled' ? 'selected' : ''}
          onClick={() => setFilterStatus('filled')}
        >
          Đủ người ({jobs.filter((j) => j.status === 'filled').length})
        </button>
        <button
          type="button"
          className={filterStatus === 'completed' ? 'selected' : ''}
          onClick={() => setFilterStatus('completed')}
        >
          Hoàn thành ({jobs.filter((j) => j.status === 'completed').length})
        </button>
        <button
          type="button"
          className={filterStatus === 'cancelled' ? 'selected' : ''}
          onClick={() => setFilterStatus('cancelled')}
        >
          Đã đóng ({jobs.filter((j) => j.status === 'cancelled').length})
        </button>
      </div>

      {/* DANH SÁCH TIN CHIA THÀNH CÁC HÌNH CHỮ NHẬT */}
      {busy ? (
        <div className="emptyState" style={{ padding: '40px 0' }}>
          <div className="loadingBar" />
          <p>Đang tải danh sách tin tuyển dụng...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="emptyState" style={{ padding: '48px 16px', background: '#fff', borderRadius: 12, border: '1px solid var(--line)' }}>
          <span style={{ fontSize: 36 }}>📋</span>
          <b style={{ fontSize: 16, marginTop: 8 }}>Không có tin tuyển dụng nào trong mục này.</b>
          <p style={{ color: 'var(--muted)', marginTop: 4 }}>Tạo tin tuyển dụng ca ngắn để thu hút ứng viên trong khu vực.</p>
          <button className="primaryBtn" onClick={handleOpenPost} style={{ marginTop: 14 }}>
            Đăng tin tuyển dụng ngay
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
            gap: 18,
            marginBottom: 30
          }}
        >
          {filtered.map((j) => {
            const candidateCount = applications.filter((a) => a.job_id === j.id).length;
            const acceptedCount = applications.filter((a) => a.job_id === j.id && a.status === 'accepted').length;

            return (
              <div
                key={j.id}
                onClick={() => setInspectingJob(j)}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 14,
                  padding: '18px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                  cursor: 'pointer',
                  transition: 'transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease',
                  position: 'relative'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 8px 18px rgba(0,0,0,0.08)';
                  e.currentTarget.style.borderColor = 'var(--brand)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.04)';
                  e.currentTarget.style.borderColor = '#e2e8f0';
                }}
              >
                <div>
                  {/* Hàng trên cùng: Thẻ phân loại & Trạng thái */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span className="tag" style={{ fontSize: 11, padding: '3px 8px' }}>{j.type}</span>
                      {j.urgent && <span className="tag urgent" style={{ fontSize: 11, padding: '3px 8px' }}>Cần gấp</span>}
                    </div>

                    <span
                      className={`status ${
                        j.status === 'open'
                          ? 'open'
                          : j.status === 'filled'
                          ? 'pending'
                          : j.status === 'completed'
                          ? 'open'
                          : 'muted'
                      }`}
                      style={{ fontSize: 11, fontWeight: 700 }}
                    >
                      {j.status === 'open'
                        ? '🟢 Đang tuyển'
                        : j.status === 'filled'
                        ? (j.hidden_reason && j.hidden_reason.includes('bắt đầu') ? '🔒 Đã khóa (Bắt đầu ca)' : '🟠 Đã đủ người')
                        : j.status === 'completed'
                        ? '🔵 Hoàn thành'
                        : (j.hidden_reason && (j.hidden_reason.includes('kết thúc') || j.hidden_reason.includes('bắt đầu')) ? '⛔ Đã hủy (Quá giờ làm)' : '⚪ Đã đóng')}
                    </span>
                  </div>

                  {/* Tiêu đề & Thu nhập */}
                  <h3
                    style={{
                      fontSize: 17,
                      fontWeight: 700,
                      color: '#0f172a',
                      margin: '0 0 6px 0',
                      lineHeight: 1.4,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}
                  >
                    {j.title}
                  </h3>

                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--brand)', marginBottom: 12 }}>
                    {formatMoney(j.pay)} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)' }}>/ ca</span>
                  </div>

                  {/* Thông tin nhanh tóm tắt */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#475569', marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>⏰</span>
                      <span style={{ fontWeight: 600 }}>{j.shift}</span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                      title={j.location}
                    >
                      <span>📍</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{j.location}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>👥</span>
                      <span>
                        Tuyển: <b style={{ color: '#0f172a' }}>{acceptedCount}/{j.slots} người</b>
                        <span style={{ color: 'var(--muted)', marginLeft: 6 }}>({candidateCount} đơn)</span>
                      </span>
                    </div>
                  </div>

                  {/* Nếu tin bị Admin ẩn hoặc Tự động khóa */}
                  {(j.status === 'cancelled' || j.status === 'filled') && j.hidden_reason && (
                    <div
                      style={{
                        padding: '8px 10px',
                        background: j.status === 'filled' ? '#fff7ed' : '#fef2f2',
                        border: `1px solid ${j.status === 'filled' ? '#fed7aa' : '#fecaca'}`,
                        borderRadius: 6,
                        fontSize: 12,
                        color: j.status === 'filled' ? '#c2410c' : '#991b1b',
                        marginBottom: 12,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <span>{j.status === 'filled' ? '🔒' : '⚠️'}</span>
                      <span><b>{j.hidden_reason.includes('kết thúc') || j.hidden_reason.includes('bắt đầu') ? 'Lý do tự động hủy:' : 'Lý do:'}</b> {j.hidden_reason}</span>
                    </div>
                  )}
                </div>

                {/* Hàng nút hành động dưới cùng */}
                <div
                  style={{
                    borderTop: '1px solid #f1f5f9',
                    paddingTop: 12,
                    marginTop: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="miniBtn"
                    style={{ background: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1' }}
                    onClick={() => setInspectingJob(j)}
                  >
                    👁️ Chi tiết tin
                  </button>

                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Link
                      to={`/employer/candidates?jobId=${j.id}`}
                      className="miniBtn"
                      style={{ textDecoration: 'none' }}
                    >
                      Ứng viên ({candidateCount})
                    </Link>

                    {j.status === 'completed' && (
                      <Link
                        to={`/employer/candidates?jobId=${j.id}`}
                        className="miniBtn"
                        style={{ background: '#ecfdf5', color: '#047857', textDecoration: 'none' }}
                      >
                        ⭐ Đánh giá
                      </Link>
                    )}

                    {j.status === 'filled' && (
                      <button
                        className="miniBtn"
                        style={{ background: '#ecfdf5', color: '#047857', fontWeight: 600 }}
                        onClick={() => handleCompleteJob(j)}
                      >
                        ✓ Hoàn thành
                      </button>
                    )}

                    {j.status === 'open' && (
                      <button
                        className="miniBtn dangerBtn"
                        onClick={() => handleCloseJob(j)}
                      >
                        Đóng tin
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL CHI TIẾT CÔNG VIỆC: MỖI THÔNG TIN RIÊNG TỪNG DÒNG RÕ RÀNG */}
      {/* ======================================================== */}
      {inspectingJob && (
        <div
          className="overlay"
          onClick={() => setInspectingJob(null)}
          style={{ zIndex: 1100 }}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 680,
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: '24px 28px',
              borderRadius: 16
            }}
          >
            {/* Header Modal */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <div className="eyebrow small" style={{ color: 'var(--brand)' }}>
                  CHI TIẾT CÔNG VIỆC · VIỆC LÀM NGẮN HẠN
                </div>
                <h2 style={{ fontSize: 21, margin: '4px 0 0', color: '#0f172a' }}>
                  {inspectingJob.title}
                </h2>
              </div>
              <button
                className="closeBtn"
                onClick={() => setInspectingJob(null)}
                style={{ position: 'static' }}
              >
                <Icon name="close" />
              </button>
            </div>

            {/* BẢNG THÔNG TIN TỪNG DÒNG RIÊNG BIỆT */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                background: '#f8fafc',
                padding: '16px 18px',
                borderRadius: 12,
                border: '1px solid #e2e8f0',
                fontSize: 14,
                marginBottom: 20
              }}
            >
              {/* Dòng 1: Tiêu đề */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📌</span> Tiêu đề công việc:
                </span>
                <span style={{ flex: 1, fontWeight: 700, color: '#0f172a' }}>
                  {inspectingJob.title}
                </span>
              </div>

              {/* Dòng 2: Cơ sở tuyển dụng */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>🏢</span> Cơ sở / Doanh nghiệp:
                </span>
                <span style={{ flex: 1, fontWeight: 600, color: '#0f172a' }}>
                  {inspectingJob.company || user?.business_name || user?.full_name || 'Nhà tuyển dụng'}
                </span>
              </div>

              {/* Dòng 3: Loại hình công việc */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>💼</span> Loại hình công việc:
                </span>
                <span style={{ flex: 1 }}>
                  <span className="tag" style={{ fontSize: 12 }}>{inspectingJob.type}</span>
                  {inspectingJob.urgent && <span className="tag urgent" style={{ fontSize: 12, marginLeft: 6 }}>Cần gấp</span>}
                </span>
              </div>

              {/* Dòng 4: Trạng thái tin */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>🚦</span> Trạng thái tin:
                </span>
                <span style={{ flex: 1 }}>
                  <span
                    className={`status ${
                      inspectingJob.status === 'open'
                        ? 'open'
                        : inspectingJob.status === 'filled'
                        ? 'pending'
                        : inspectingJob.status === 'completed'
                        ? 'open'
                        : 'muted'
                    }`}
                    style={{ fontSize: 12, fontWeight: 700 }}
                  >
                    {inspectingJob.status === 'open'
                      ? '🟢 Đang mở tuyển ứng viên'
                      : inspectingJob.status === 'filled'
                      ? '🟠 Đã đủ số lượng người nhận việc (Đang trong ca)'
                      : inspectingJob.status === 'completed'
                      ? '🔵 Ca làm việc đã hoàn thành'
                      : '⚪ Tin đã đóng hoặc bị ẩn'}
                  </span>
                </span>
              </div>

              {/* Dòng 5: Mức lương / Thu nhập */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>💰</span> Mức lương / Thu nhập:
                </span>
                <span style={{ flex: 1, fontWeight: 800, fontSize: 16, color: 'var(--brand)' }}>
                  {formatMoney(inspectingJob.pay)} <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>/ ca</span>
                </span>
              </div>

              {/* Dòng 6: Khung giờ làm việc */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>⏰</span> Khung giờ làm việc:
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>
                    {inspectingJob.shift}
                  </div>
                  {inspectingJob.shift_start_at && inspectingJob.shift_end_at && (
                    <div style={{ fontSize: 12, color: '#0f766e', marginTop: 4, fontWeight: 500 }}>
                      📅 Bắt đầu: {new Date(inspectingJob.shift_start_at).toLocaleString('vi-VN')} ➔ Kết thúc: {new Date(inspectingJob.shift_end_at).toLocaleString('vi-VN')}
                    </div>
                  )}
                </div>
              </div>

              {/* Dòng 7: Số lượng cần tuyển */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>👥</span> Số lượng cần tuyển:
                </span>
                <span style={{ flex: 1, color: '#0f172a' }}>
                  <b>{applications.filter((a) => a.job_id === inspectingJob.id && a.status === 'accepted').length}</b> / <b>{inspectingJob.slots} người</b>
                  {applications.filter((a) => a.job_id === inspectingJob.id && a.status === 'accepted').length >= inspectingJob.slots ? (
                    <span style={{ color: '#b91c1c', fontWeight: 700, marginLeft: 8 }}>
                      (🔒 Đã tuyển đủ người — tự động khóa nhận)
                    </span>
                  ) : (
                    <span style={{ color: '#64748b', marginLeft: 8 }}>
                      (Tổng cộng {applications.filter((a) => a.job_id === inspectingJob.id).length} ứng viên đã nộp đơn)
                    </span>
                  )}
                </span>
              </div>

              {/* Dòng 8: Địa chỉ làm việc */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📍</span> Địa điểm làm việc:
                </span>
                <span style={{ flex: 1, fontWeight: 600, color: '#0f172a' }}>
                  {inspectingJob.location}
                </span>
              </div>

              {/* Dòng 8.5: Số điện thoại liên hệ */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📞</span> Số điện thoại liên hệ:
                </span>
                <span style={{ flex: 1, fontWeight: 700, color: '#0f766e' }}>
                  {inspectingJob.phone || user?.phone || 'Chưa cập nhật'}
                </span>
              </div>

              {/* Dòng 9: Tọa độ & Bản đồ OpenStreetMap */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderBottom: '1px dashed #cbd5e1', paddingBottom: 12 }}>
                <span style={{ color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>🗺️</span> Vị trí địa lý nơi làm việc:
                </span>
                <div style={{ width: '100%', marginTop: 4 }}>
                  {inspectingJob.latitude && inspectingJob.longitude ? (
                    <MapView job={inspectingJob} height={200} showDirections={true} />
                  ) : (
                    <span style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: 13 }}>Chưa có dữ liệu tọa độ bản đồ</span>
                  )}
                </div>
              </div>

              {/* Dòng 10: Mô tả công việc chi tiết */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📝</span> Mô tả công việc:
                </span>
                <div
                  style={{
                    flex: 1,
                    background: '#ffffff',
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    lineHeight: 1.6,
                    color: '#334155',
                    whiteSpace: 'pre-line'
                  }}
                >
                  {inspectingJob.desc || inspectingJob.description || 'Chưa cập nhật mô tả chi tiết.'}
                </div>
              </div>

              {/* Dòng 11: Yêu cầu công việc */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📋</span> Yêu cầu ứng viên:
                </span>
                <span style={{ flex: 1, color: '#334155' }}>
                  {inspectingJob.requirements || 'Nhanh nhẹn, nhiệt tình, có trách nhiệm và đến đúng giờ.'}
                </span>
              </div>

              {/* Dòng 12: Quyền lợi & Đãi ngộ */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>🎁</span> Quyền lợi được hưởng:
                </span>
                <span style={{ flex: 1, color: '#334155' }}>
                  {inspectingJob.benefits || 'Được hướng dẫn công việc chu đáo, thanh toán tiền công sòng phẳng ngay sau khi hoàn thành ca.'}
                </span>
              </div>

              {/* Dòng 13: Thời gian đăng tin */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>🕒</span> Thời gian đăng:
                </span>
                <span style={{ flex: 1, color: '#047857', fontWeight: 600 }}>
                  {inspectingJob.created_at ? new Date(inspectingJob.created_at).toLocaleString('vi-VN') : 'Mới đăng gần đây'}
                </span>
              </div>

              {/* Dòng 14: Đánh giá & Phản hồi sau ca làm việc */}
              <div style={{ display: 'flex', borderBottom: inspectingJob.hidden_reason ? '1px dashed #cbd5e1' : 'none', paddingBottom: inspectingJob.hidden_reason ? 8 : 0 }}>
                <span style={{ width: 180, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>⭐</span> Nhận xét sau ca:
                </span>
                <div style={{ flex: 1 }}>
                  {inspectingReviews.length === 0 ? (
                    <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Chưa có đánh giá nào từ các ứng viên trong ca này.</span>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {inspectingReviews.map((r) => (
                        <div key={r.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '8px 12px', fontSize: 13 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <b style={{ color: '#0f172a' }}>
                              {r.reviewer_name}{' '}
                              <span style={{ fontSize: 11, fontWeight: 400, color: '#64748b' }}>
                                ({r.reviewer_role === 'worker' ? 'Ứng viên' : 'Nhà tuyển dụng'})
                              </span>
                            </b>
                            <span style={{ color: '#f59e0b', fontWeight: 700 }}>
                              {'★'.repeat(r.rating || 5)}{'☆'.repeat(5 - (r.rating || 5))} ({r.rating}★)
                            </span>
                          </div>
                          <div style={{ color: '#334155', fontStyle: 'italic', marginTop: 3 }}>
                            "{r.comment || 'Không có nhận xét chi tiết.'}"
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Dòng 14 (Nếu có lý do Admin ẩn tin) */}
              {inspectingJob.hidden_reason && (
                <div style={{ display: 'flex', color: '#991b1b', background: '#fef2f2', padding: 10, borderRadius: 8 }}>
                  <span style={{ width: 180, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>⚠️</span> Lý do bị ẩn:
                  </span>
                  <span style={{ flex: 1, fontWeight: 600 }}>
                    {inspectingJob.hidden_reason}
                  </span>
                </div>
              )}
            </div>

            {/* Các nút hành động trong Modal */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Link
                to={`/employer/candidates?jobId=${inspectingJob.id}`}
                className="primaryBtn"
                style={{ textDecoration: 'none' }}
              >
                👥 Quản lý ứng viên ({applications.filter((a) => a.job_id === inspectingJob.id).length})
              </Link>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {inspectingJob.status === 'filled' && (
                  <button
                    className="primaryBtn"
                    style={{ background: '#059669', borderColor: '#059669' }}
                    onClick={() => handleCompleteJob(inspectingJob)}
                  >
                    ✓ Xác nhận hoàn thành ca
                  </button>
                )}

                {inspectingJob.status === 'open' && (
                  <button
                    className="outlineBtn"
                    style={{ color: '#dc2626', borderColor: '#fca5a5' }}
                    onClick={() => handleCloseJob(inspectingJob)}
                  >
                    Đóng tin tuyển dụng
                  </button>
                )}

                <button
                  className="outlineBtn"
                  onClick={() => setInspectingJob(null)}
                >
                  Đóng cửa sổ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
