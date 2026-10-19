import React, { useState, useEffect, useCallback } from 'react';
import { api, formatMoney, buildGoogleMapsUrl, buildDirectionsUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';

export default function AdminJobs() {
  const { notify } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [busy, setBusy] = useState(true);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  // Modal Chi tiết tin từng dòng
  const [inspectingJob, setInspectingJob] = useState(null);
  const [inspectingReviews, setInspectingReviews] = useState([]);

  // Modal Ẩn tin
  const [hideJobModal, setHideJobModal] = useState(null); // job object
  const [hideReasonPreset, setHideReasonPreset] = useState('Tin tuyển dụng sai sự thật hoặc mập mờ mô tả công việc');
  const [hideReasonText, setHideReasonText] = useState('Tin tuyển dụng sai sự thật hoặc mập mờ mô tả công việc');
  const [submittingHide, setSubmittingHide] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api('/admin/overview');
      setJobs(res.jobs || []);
    } catch (e) {
      notify?.(e.message || 'Lỗi khi tải danh sách tin tuyển dụng.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (inspectingJob?.id) {
      api(`/jobs/${inspectingJob.id}/reviews`)
        .then((res) => setInspectingReviews(res.reviews || []))
        .catch(() => setInspectingReviews([]));
    } else {
      setInspectingReviews([]);
    }
  }, [inspectingJob]);

  const openHideModal = (job, e) => {
    if (e) e.stopPropagation();
    if (job?.status === 'completed') {
      notify('Tin tuyển dụng này đã hoàn thành, không thể ẩn tin được nữa.');
      return;
    }
    setHideJobModal(job);
    const defaultReason = 'Tin tuyển dụng sai sự thật hoặc mập mờ mô tả công việc';
    setHideReasonPreset(defaultReason);
    setHideReasonText(defaultReason);
  };

  const handleConfirmHide = async () => {
    if (!hideJobModal) return;
    if (hideJobModal.status === 'completed') {
      notify('Tin tuyển dụng này đã hoàn thành, không thể ẩn tin được nữa.');
      setHideJobModal(null);
      return;
    }
    if (!hideReasonText.trim()) {
      notify('Vui lòng nhập lý do ẩn tin để thông báo cho nhà tuyển dụng.');
      return;
    }

    setSubmittingHide(true);
    try {
      const res = await api(`/admin/jobs/${hideJobModal.id}/moderation`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled', reason: hideReasonText })
      });
      notify(res.message || 'Đã ẩn tin tuyển dụng và gửi lý do cho nhà tuyển dụng.');
      if (inspectingJob?.id === hideJobModal.id) {
        setInspectingJob((prev) => (prev ? { ...prev, status: 'cancelled', hidden_reason: hideReasonText } : null));
      }
      setHideJobModal(null);
      await load();
    } catch (e) {
      notify(e.message || 'Thao tác ẩn tin thất bại.');
    } finally {
      setSubmittingHide(false);
    }
  };

  const handleReopenJob = async (job, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`Bạn có chắc chắn muốn mở lại tin tuyển dụng "${job.title}" của ${job.employer_name || 'nhà tuyển dụng'}?`)) {
      return;
    }

    try {
      const res = await api(`/admin/jobs/${job.id}/moderation`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'open' })
      });
      notify(res.message || 'Đã mở lại tin tuyển dụng thành công.');
      if (inspectingJob?.id === job.id) {
        setInspectingJob((prev) => (prev ? { ...prev, status: 'open', hidden_reason: null } : null));
      }
      await load();
    } catch (e) {
      notify(e.message || 'Thao tác mở lại tin thất bại.');
    }
  };

  const filtered = jobs.filter((j) => {
    if (filter !== 'all' && j.status !== filter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        j.title?.toLowerCase().includes(q) ||
        j.location?.toLowerCase().includes(q) ||
        j.employer_name?.toLowerCase().includes(q) ||
        j.employer_phone?.toLowerCase().includes(q) ||
        j.employer_email?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small">QUẢN TRỊ VIÊN · KIỂM DUYỆT TIN</div>
          <h1>Quản lý Tin tuyển dụng</h1>
          <p>
            Xem danh sách tin tuyển dụng dạng thẻ hình chữ nhật. Bấm vào bất kỳ tin nào để xem đầy đủ nội dung chi tiết từng dòng.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center', margin: '16px 0', flexWrap: 'wrap' }}>
        <div className="searchField" style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 8, padding: '6px 12px', minWidth: 320 }}>
          <Icon name="search" size={16} />
          <input
            placeholder="Tìm theo tiêu đề, người đăng, SĐT, khu vực..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ border: 0, outline: 0, fontSize: 13, width: '100%' }}
          />
        </div>

        <div className="adminTabs" style={{ margin: 0 }}>
          <button
            type="button"
            className={filter === 'all' ? 'selected' : ''}
            onClick={() => setFilter('all')}
          >
            Tất cả ({jobs.length})
          </button>
          <button
            type="button"
            className={filter === 'open' ? 'selected' : ''}
            onClick={() => setFilter('open')}
          >
            Đang mở ({jobs.filter((j) => j.status === 'open').length})
          </button>
          <button
            type="button"
            className={filter === 'filled' ? 'selected' : ''}
            onClick={() => setFilter('filled')}
          >
            Đủ người ({jobs.filter((j) => j.status === 'filled').length})
          </button>
          <button
            type="button"
            className={filter === 'completed' ? 'selected' : ''}
            onClick={() => setFilter('completed')}
          >
            Đã xong ({jobs.filter((j) => j.status === 'completed').length})
          </button>
          <button
            type="button"
            className={filter === 'cancelled' ? 'selected' : ''}
            onClick={() => setFilter('cancelled')}
          >
            Đã ẩn/đóng ({jobs.filter((j) => j.status === 'cancelled').length})
          </button>
        </div>
      </div>

      {/* DANH SÁCH TIN TUYỂN DỤNG DẠNG HÌNH CHỮ NHẬT */}
      {busy ? (
        <div className="emptyState" style={{ padding: '40px 0' }}>
          <div className="loadingBar" />
          <p>Đang tải tin tuyển dụng...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="emptyState" style={{ padding: '48px 16px', background: '#fff', borderRadius: 12, border: '1px solid var(--line)' }}>
          <span style={{ fontSize: 36 }}>📋</span>
          <b style={{ fontSize: 16, marginTop: 8 }}>Không tìm thấy tin tuyển dụng nào.</b>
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
          {filtered.map((j) => (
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
                {/* Header card: Tag & Status */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="tag" style={{ fontSize: 11, padding: '3px 8px' }}>{j.job_type}</span>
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
                      ? '🟢 Đang mở'
                      : j.status === 'filled'
                      ? '🟠 Đủ người'
                      : j.status === 'completed'
                      ? '🔵 Hoàn thành'
                      : '⚪ Đã ẩn/đóng'}
                  </span>
                </div>

                {/* Tiêu đề & Thu nhập */}
                <h3
                  style={{
                    fontSize: 16,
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#475569', marginBottom: 12 }}>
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
                    <span>Cần: <b>{j.slots} người</b> ({j.application_count || 0} đơn ứng tuyển)</span>
                  </div>
                </div>

                {/* Khối tóm tắt người đăng */}
                <div
                  style={{
                    background: '#f8fafc',
                    padding: '8px 10px',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#334155',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    marginBottom: 12
                  }}
                >
                  <div>👤 NTD: <b style={{ color: '#0f172a' }}>{j.employer_name || 'Chưa có'}</b></div>
                  <div>📞 SĐT: <b>{j.employer_phone || 'Chưa có'}</b></div>
                  <div>🕒 Đăng: {new Date(j.created_at).toLocaleString('vi-VN')}</div>
                </div>

                {/* Nếu tin bị Admin ẩn */}
                {j.status === 'cancelled' && j.hidden_reason && (
                  <div
                    style={{
                      padding: '8px 10px',
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: 6,
                      fontSize: 12,
                      color: '#991b1b',
                      marginBottom: 12,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <span>⚠️</span>
                    <span><b>Bị ẩn:</b> {j.hidden_reason}</span>
                  </div>
                )}
              </div>

              {/* Hàng nút hành động dưới cùng */}
              <div
                style={{
                  borderTop: '1px solid #f1f5f9',
                  paddingTop: 12,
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

                <div>
                  {j.status === 'completed' ? (
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: '#166534',
                        background: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        padding: '4px 10px',
                        borderRadius: 6,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4
                      }}
                    >
                      ✓ Đã hoàn tất
                    </span>
                  ) : j.status !== 'cancelled' ? (
                    <button
                      className="miniBtn dangerBtn"
                      onClick={(e) => openHideModal(j, e)}
                    >
                      Ẩn tin vi phạm
                    </button>
                  ) : (
                    <button
                      className="miniBtn"
                      style={{ background: '#ecfdf5', color: '#047857' }}
                      onClick={(e) => handleReopenJob(j, e)}
                    >
                      Mở lại tin
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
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
              maxWidth: 720,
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
                  QUẢN TRỊ VIÊN · CHI TIẾT TIN TUYỂN DỤNG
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
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📌</span> Tiêu đề công việc:
                </span>
                <span style={{ flex: 1, fontWeight: 700, color: '#0f172a' }}>
                  {inspectingJob.title}
                </span>
              </div>

              {/* Dòng 2: Người đăng & Cơ sở */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>🏢</span> Cơ sở / Nhà tuyển dụng:
                </span>
                <span style={{ flex: 1, fontWeight: 600, color: '#0f172a' }}>
                  {inspectingJob.employer_name || inspectingJob.company || 'Chưa cập nhật'}
                </span>
              </div>

              {/* Dòng 3: Liên hệ NTD */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📞</span> Thông tin liên hệ NTD:
                </span>
                <span style={{ flex: 1, color: '#0f172a' }}>
                  SĐT: <b>{inspectingJob.employer_phone || 'Chưa có'}</b> · Email: <b>{inspectingJob.employer_email || 'Chưa có'}</b>
                </span>
              </div>

              {/* Dòng 4: Loại hình công việc */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>💼</span> Loại hình công việc:
                </span>
                <span style={{ flex: 1 }}>
                  <span className="tag" style={{ fontSize: 12 }}>{inspectingJob.job_type}</span>
                  {inspectingJob.urgent && <span className="tag urgent" style={{ fontSize: 12, marginLeft: 6 }}>Cần gấp</span>}
                </span>
              </div>

              {/* Dòng 5: Trạng thái tin */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>🚦</span> Trạng thái hiện tại:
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
                      ? '🟠 Đã đủ số lượng người'
                      : inspectingJob.status === 'completed'
                      ? '🔵 Ca làm việc đã hoàn thành'
                      : '⚪ Đã đóng hoặc bị ẩn vi phạm'}
                  </span>
                </span>
              </div>

              {/* Dòng 6: Mức lương / Thu nhập */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>💰</span> Mức lương / Thu nhập:
                </span>
                <span style={{ flex: 1, fontWeight: 800, fontSize: 16, color: 'var(--brand)' }}>
                  {formatMoney(inspectingJob.pay)} <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>/ ca</span>
                </span>
              </div>

              {/* Dòng 7: Khung giờ làm việc */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>⏰</span> Khung giờ ca làm:
                </span>
                <span style={{ flex: 1, fontWeight: 700, color: '#0f172a' }}>
                  {inspectingJob.shift}
                </span>
              </div>

              {/* Dòng 8: Số lượng cần tuyển */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>👥</span> Số lượng cần tuyển:
                </span>
                <span style={{ flex: 1, color: '#0f172a' }}>
                  Cần tuyển: <b>{inspectingJob.slots} người</b> (Đã có <b>{inspectingJob.application_count || 0} đơn ứng tuyển</b>)
                </span>
              </div>

              {/* Dòng 9: Địa điểm làm việc */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📍</span> Địa điểm làm việc:
                </span>
                <span style={{ flex: 1, fontWeight: 600, color: '#0f172a' }}>
                  {inspectingJob.location}
                </span>
              </div>

              {/* Dòng 10: Tọa độ & Bản đồ Google Maps */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>🗺️</span> Bản đồ & Chỉ đường:
                </span>
                <div style={{ flex: 1 }}>
                  {inspectingJob.latitude && inspectingJob.longitude ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <span style={{ fontSize: 13, color: '#475569' }}>
                        Tọa độ GPS: <b>{Number(inspectingJob.latitude).toFixed(6)}, {Number(inspectingJob.longitude).toFixed(6)}</b>
                      </span>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <a
                          href={inspectingJob.map_url || buildGoogleMapsUrl(inspectingJob.latitude, inspectingJob.longitude)}
                          target="_blank"
                          rel="noreferrer"
                          className="miniBtn"
                          style={{
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                        >
                          🗺️ Mở vị trí trên Google Maps ↗
                        </a>
                        <a
                          href={buildDirectionsUrl(inspectingJob.latitude, inspectingJob.longitude)}
                          target="_blank"
                          rel="noreferrer"
                          className="miniBtn"
                          style={{
                            background: '#f0fdf4',
                            color: '#15803d',
                            border: '1px solid #bbf7d0',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                        >
                          🧭 Chỉ đường tới nơi làm việc ↗
                        </a>
                      </div>
                    </div>
                  ) : (
                    <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Chưa có dữ liệu tọa độ bản đồ</span>
                  )}
                </div>
              </div>

              {/* Dòng 11: Mô tả chi tiết */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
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
                  {inspectingJob.description || inspectingJob.desc || 'Chưa cập nhật mô tả chi tiết.'}
                </div>
              </div>

              {/* Dòng 12: Yêu cầu ứng viên */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📋</span> Yêu cầu ứng viên:
                </span>
                <span style={{ flex: 1, color: '#334155' }}>
                  {inspectingJob.requirements || 'Nhanh nhẹn, nhiệt tình, có trách nhiệm và đến đúng giờ.'}
                </span>
              </div>

              {/* Dòng 13: Quyền lợi đãi ngộ */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>🎁</span> Quyền lợi đãi ngộ:
                </span>
                <span style={{ flex: 1, color: '#334155' }}>
                  {inspectingJob.benefits || 'Được hướng dẫn cụ thể công việc, thanh toán tiền công sòng phẳng.'}
                </span>
              </div>

              {/* Dòng 14: Thời gian đăng tin */}
              <div style={{ display: 'flex', borderBottom: '1px dashed #cbd5e1', paddingBottom: 8 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>🕒</span> Thời gian đăng tin:
                </span>
                <span style={{ flex: 1, color: '#047857', fontWeight: 600 }}>
                  {new Date(inspectingJob.created_at).toLocaleString('vi-VN')}
                </span>
              </div>

              {/* Dòng 15: Đánh giá & Phản hồi 2 chiều */}
              <div style={{ display: 'flex', borderBottom: inspectingJob.hidden_reason ? '1px dashed #cbd5e1' : 'none', paddingBottom: inspectingJob.hidden_reason ? 8 : 0 }}>
                <span style={{ width: 190, color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>⭐</span> Đánh giá & Nhận xét:
                </span>
                <div style={{ flex: 1 }}>
                  {inspectingReviews.length === 0 ? (
                    <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Chưa có đánh giá nào cho ca làm này.</span>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {inspectingReviews.map((r) => (
                        <div key={r.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '8px 12px', fontSize: 13 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <b style={{ color: '#0f172a' }}>
                              {r.reviewer_name}{' '}
                              <span style={{ fontSize: 11, fontWeight: 400, color: '#64748b' }}>
                                ({r.reviewer_role === 'worker' ? 'Ứng viên đánh giá' : 'Nhà tuyển dụng đánh giá'})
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

              {/* Dòng 15 (Nếu tin bị ẩn) */}
              {inspectingJob.hidden_reason && (
                <div style={{ display: 'flex', color: '#991b1b', background: '#fef2f2', padding: 10, borderRadius: 8 }}>
                  <span style={{ width: 190, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>⚠️</span> Lý do đã ẩn tin:
                  </span>
                  <span style={{ flex: 1, fontWeight: 600 }}>
                    {inspectingJob.hidden_reason}
                  </span>
                </div>
              )}
            </div>

            {/* Các nút hành động trong Modal */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div>
                {inspectingJob.status === 'completed' ? (
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#166534',
                      background: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      padding: '8px 14px',
                      borderRadius: 8,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    ✓ Tin đã hoàn thành thành công · Không thể ẩn tin
                  </span>
                ) : inspectingJob.status !== 'cancelled' ? (
                  <button
                    className="primaryBtn dangerBtn"
                    onClick={() => openHideModal(inspectingJob)}
                  >
                    ⚠️ Ẩn tin vi phạm & Gửi lý do cho NTD
                  </button>
                ) : (
                  <button
                    className="primaryBtn"
                    style={{ background: '#059669', borderColor: '#059669' }}
                    onClick={() => handleReopenJob(inspectingJob)}
                  >
                    ✓ Mở lại tin tuyển dụng này
                  </button>
                )}
              </div>

              <button
                className="outlineBtn"
                onClick={() => setInspectingJob(null)}
              >
                Đóng cửa sổ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ẩn tin kèm lý do */}
      {hideJobModal && (
        <div className="overlay" onClick={() => setHideJobModal(null)} style={{ zIndex: 1200 }}>
          <div
            className="modal authModal"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 540, width: '100%' }}
          >
            <button className="closeBtn" onClick={() => setHideJobModal(null)}>
              <Icon name="close" />
            </button>
            <div className="eyebrow small" style={{ color: '#b91c1c' }}>
              KIỂM DUYỆT · ẨN TIN TUYỂN DỤNG
            </div>
            <h2 style={{ fontSize: 20, margin: '4px 0 8px 0' }}>Ẩn tin tuyển dụng vi phạm</h2>
            <p style={{ margin: '0 0 14px 0', fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
              Tin: <b>"{hideJobModal.title}"</b> của người đăng <b>{hideJobModal.employer_name}</b> ({hideJobModal.employer_email}).
              Hệ thống sẽ ẩn tin khỏi danh sách tìm việc và gửi thông báo trực tiếp lý do đến nhà tuyển dụng.
            </p>

            <div>
              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13 }}>
                Chọn phân loại lý do ẩn tin:
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                {[
                  'Tin tuyển dụng sai sự thật hoặc mập mờ mô tả công việc',
                  'Mức thu nhập hoặc thời gian ca làm không đúng thực tế',
                  'Có dấu hiệu thu phí người lao động / lừa đảo',
                  'Địa điểm làm việc không chính xác hoặc không an toàn',
                  'Nội dung vi phạm chính sách cộng đồng và pháp luật',
                  'Khác (tự nhập lý do bên dưới)'
                ].map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    className="outlineBtn"
                    style={{
                      textAlign: 'left',
                      fontSize: 12,
                      padding: '8px 12px',
                      borderRadius: 6,
                      border: hideReasonPreset === reason ? '2px solid #ef4444' : '1px solid var(--line)',
                      background: hideReasonPreset === reason ? '#fef2f2' : '#fff',
                      color: hideReasonPreset === reason ? '#b91c1c' : '#334155',
                      fontWeight: hideReasonPreset === reason ? 600 : 400
                    }}
                    onClick={() => {
                      setHideReasonPreset(reason);
                      if (reason !== 'Khác (tự nhập lý do bên dưới)') {
                        setHideReasonText(reason);
                      } else {
                        setHideReasonText('');
                      }
                    }}
                  >
                    {reason}
                  </button>
                ))}
              </div>

              <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13 }}>
                Lý do chi tiết gửi đến Nhà tuyển dụng:
              </label>
              <textarea
                rows={3}
                value={hideReasonText}
                onChange={(e) => setHideReasonText(e.target.value)}
                placeholder="Nhập lý do chi tiết để thông báo cho nhà tuyển dụng sửa lại..."
                style={{
                  width: '100%',
                  padding: 10,
                  borderRadius: 8,
                  border: '1px solid var(--line)',
                  fontSize: 13,
                  marginBottom: 16
                }}
              />

              <div className="modalActions">
                <button className="outlineBtn" onClick={() => setHideJobModal(null)}>
                  Hủy
                </button>
                <button
                  className="primaryBtn dangerBtn"
                  disabled={submittingHide || !hideReasonText.trim()}
                  onClick={handleConfirmHide}
                >
                  {submittingHide ? 'Đang gửi...' : 'Xác nhận ẩn tin & Gửi thông báo'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
