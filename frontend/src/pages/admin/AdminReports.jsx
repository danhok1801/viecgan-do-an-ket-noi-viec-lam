import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';

export default function AdminReports() {
  const { notify } = useAuth();
  const [reports, setReports] = useState([]);
  const [busy, setBusy] = useState(true);
  const [filter, setFilter] = useState('all');
  const [activeReport, setActiveReport] = useState(null);
  const [targetStatus, setTargetStatus] = useState('resolved');
  const [adminNote, setAdminNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api('/admin/reports');
      setReports(res.reports || []);
    } catch (e) {
      // Fallback
      try {
        const fallbackRes = await api('/admin/overview');
        setReports(fallbackRes.reports || []);
      } catch {
        notify?.(e.message || 'Lỗi khi tải danh sách báo cáo khiếu nại.');
      }
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleOpenProcess = (report) => {
    setActiveReport(report);
    setTargetStatus(report.status === 'open' ? 'resolved' : report.status);
    setAdminNote(report.admin_note || '');
  };

  const handleSaveProcess = async () => {
    if (!activeReport) return;
    setSubmitting(true);
    try {
      const noteToSend = adminNote.trim() || (
        targetStatus === 'resolved'
          ? 'Ban quản trị đã giải quyết thỏa đáng khiếu nại theo quy chế hệ thống.'
          : targetStatus === 'dismissed'
          ? 'Khiếu nại không đủ bằng chứng hoặc đã được hai bên tự thương lượng.'
          : 'Ban quản trị đang tiếp nhận và liên hệ đối soát hai bên.'
      );

      await api(`/admin/reports/${activeReport.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: targetStatus,
          adminNote: noteToSend
        })
      });

      notify('Cập nhật trạng thái xử lý khiếu nại thành công!');
      setActiveReport(null);
      setAdminNote('');
      await load();
    } catch (e) {
      notify(e.message || 'Thao tác xử lý thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = reports.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'open') return r.status === 'open';
    if (filter === 'reviewing') return r.status === 'reviewing';
    return r.status === filter;
  });

  return (
    <div>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small" style={{ color: '#b91c1c' }}>QUẢN TRỊ VIÊN · KHIẾU NẠI & TRANH CHẤP</div>
          <h1>Báo cáo & Khiếu nại người dùng</h1>
          <p>
            Tiếp nhận và giải quyết các khiếu nại hai chiều giữa Người lao động và Nhà tuyển dụng: bùng ca, quỵt lương, lừa đảo, thái độ thô lỗ.
          </p>
        </div>
      </div>

      {/* Tabs lọc */}
      <div className="adminTabs" style={{ marginTop: 16, marginBottom: 18 }}>
        <button
          type="button"
          className={filter === 'all' ? 'selected' : ''}
          onClick={() => setFilter('all')}
        >
          Tất cả ({reports.length})
        </button>
        <button
          type="button"
          className={filter === 'open' ? 'selected' : ''}
          onClick={() => setFilter('open')}
        >
          Chờ xử lý ({reports.filter((r) => r.status === 'open').length})
        </button>
        <button
          type="button"
          className={filter === 'reviewing' ? 'selected' : ''}
          onClick={() => setFilter('reviewing')}
        >
          Đang xem xét ({reports.filter((r) => r.status === 'reviewing').length})
        </button>
        <button
          type="button"
          className={filter === 'resolved' ? 'selected' : ''}
          onClick={() => setFilter('resolved')}
        >
          Đã giải quyết ({reports.filter((r) => r.status === 'resolved').length})
        </button>
        <button
          type="button"
          className={filter === 'dismissed' ? 'selected' : ''}
          onClick={() => setFilter('dismissed')}
        >
          Đã bác bỏ ({reports.filter((r) => r.status === 'dismissed').length})
        </button>
      </div>

      <div className="panel" style={{ padding: '8px 20px', borderRadius: 14 }}>
        {busy ? (
          <div className="emptyState" style={{ padding: '40px 0' }}>
            <div className="loadingBar" />
            <p>Đang tải danh sách khiếu nại...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="emptyState" style={{ padding: '48px 12px' }}>
            <span style={{ fontSize: 36 }}>🛡️</span>
            <b style={{ marginTop: 8, fontSize: 16 }}>Không có khiếu nại nào trong mục này.</b>
            <p style={{ color: 'var(--muted)', marginTop: 4 }}>
              Hệ thống vận hành an toàn và chưa phát sinh báo cáo vi phạm cần giải quyết.
            </p>
          </div>
        ) : (
          filtered.map((r) => {
            const statusConfig = {
              open: { label: '🟡 Chờ tiếp nhận', bg: '#fef3c7', text: '#92400e', border: '#fde68a' },
              reviewing: { label: '🔵 Đang xem xét', bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
              resolved: { label: '🟢 Đã giải quyết', bg: '#f0fdf4', text: '#166534', border: '#bbf7d0' },
              dismissed: { label: '⚪ Đã bác bỏ', bg: '#f8fafc', text: '#475569', border: '#cbd5e1' }
            }[r.status] || { label: r.status, bg: '#f1f5f9', text: '#334155', border: '#cbd5e1' };

            const isWorkerReporting = r.reporter_role === 'worker';

            return (
              <div
                key={r.id}
                style={{
                  padding: '18px 0',
                  borderBottom: '1px solid #f1f5f9',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}
              >
                {/* Header hàng */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          padding: '3px 10px',
                          borderRadius: 20,
                          background: statusConfig.bg,
                          color: statusConfig.text,
                          border: `1px solid ${statusConfig.border}`
                        }}
                      >
                        {statusConfig.label}
                      </span>

                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          padding: '3px 10px',
                          borderRadius: 20,
                          background: isWorkerReporting ? '#e0f2fe' : '#fef3c7',
                          color: isWorkerReporting ? '#0369a1' : '#b45309'
                        }}
                      >
                        {isWorkerReporting ? '👷 NLĐ khiếu nại NTD' : '🏢 NTD khiếu nại Ứng viên'}
                      </span>

                      <span style={{ fontSize: 12, color: '#64748b' }}>
                        Mã #{r.id} · {new Date(r.created_at).toLocaleString('vi-VN')}
                      </span>
                    </div>

                    <h3 style={{ fontSize: 16, margin: '6px 0 2px 0', color: '#b91c1c' }}>
                      🚩 {r.category}
                    </h3>
                  </div>

                  <button
                    type="button"
                    className="primaryBtn"
                    style={{
                      background: r.status === 'resolved' ? '#f1f5f9' : '#0f766e',
                      color: r.status === 'resolved' ? '#334155' : '#ffffff',
                      border: r.status === 'resolved' ? '1px solid #cbd5e1' : 'none',
                      fontSize: 13,
                      padding: '6px 14px'
                    }}
                    onClick={() => handleOpenProcess(r)}
                  >
                    {r.status === 'resolved' ? '✏️ Cập nhật xử lý' : '⚙️ Xử lý khiếu nại'}
                  </button>
                </div>

                {/* Các bên liên quan */}
                <div style={{ fontSize: 13, color: '#334155', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  <div>
                    <b>Người gửi đơn:</b> <span style={{ color: '#0f172a', fontWeight: 600 }}>{r.reporter_name || 'Người dùng'}</span>
                    {r.reporter_phone && <span style={{ color: '#64748b', marginLeft: 4 }}>({r.reporter_phone})</span>}
                  </div>
                  <div>
                    <b>Đối tượng bị phản ánh:</b> <span style={{ color: '#b91c1c', fontWeight: 600 }}>{r.target_name || 'Chưa xác định'}</span>
                    {r.target_phone && <span style={{ color: '#64748b', marginLeft: 4 }}>({r.target_phone})</span>}
                  </div>
                  {r.job_title && (
                    <div>
                      <b>Công việc:</b> <span style={{ color: '#0f766e', fontWeight: 600 }}>{r.job_title}</span>
                    </div>
                  )}
                </div>

                {/* Nội dung khiếu nại */}
                <div
                  style={{
                    background: '#f8fafc',
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 13,
                    color: '#334155',
                    lineHeight: 1.5,
                    whiteSpace: 'pre-line'
                  }}
                >
                  <b>Nội dung khiếu nại:</b> {r.description}
                  {r.evidence_url && (
                    <div style={{ marginTop: 6 }}>
                      <a
                        href={r.evidence_url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: '#0f766e', textDecoration: 'none', fontWeight: 600 }}
                      >
                        🔗 Link bằng chứng đính kèm ↗
                      </a>
                    </div>
                  )}
                </div>

                {/* Ghi chú của Admin nếu có */}
                {r.admin_note && (
                  <div
                    style={{
                      background: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      borderRadius: 8,
                      padding: '8px 12px',
                      fontSize: 12,
                      color: '#166534'
                    }}
                  >
                    <b>Ghi chú xử lý của Quản trị viên:</b> {r.admin_note}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal xử lý khiếu nại */}
      {activeReport && (
        <div className="overlay" onClick={() => setActiveReport(null)}>
          <div
            className="modal"
            style={{ maxWidth: 520, width: '100%', padding: '24px 28px', borderRadius: 16 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>
              <h3 style={{ fontSize: 18, margin: 0, color: '#0f172a' }}>
                Xử lý khiếu nại #{activeReport.id}
              </h3>
              <button
                type="button"
                onClick={() => setActiveReport(null)}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: '50%', width: 28, height: 28, cursor: 'pointer', fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: 13, color: '#475569', marginBottom: 14 }}>
              <div><b>Lý do:</b> <span style={{ color: '#b91c1c' }}>{activeReport.category}</span></div>
              <div><b>Người gửi:</b> {activeReport.reporter_name} → <b>Bị khiếu nại:</b> {activeReport.target_name}</div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6, color: '#334155' }}>
                Cập nhật trạng thái xử lý:
              </label>
              <select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14, background: '#fff' }}
              >
                <option value="reviewing">🔵 Đang xem xét & xác minh hai bên</option>
                <option value="resolved">🟢 Đã giải quyết (Đưa ra kết luận thỏa đáng)</option>
                <option value="dismissed">⚪ Bác bỏ khiếu nại (Không đủ căn cứ / Hủy)</option>
                <option value="open">🟡 Chờ tiếp nhận</option>
              </select>
            </div>

            <div style={{ marginBottom: 18 }}>
              <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6, color: '#334155' }}>
                Ghi chú & Lời phản hồi gửi người dùng:
              </label>
              <textarea
                rows={4}
                placeholder="Nhập kết quả xử lý, biện pháp giải quyết hoặc hướng dẫn hòa giải. Lời nhắn này sẽ được gửi trực tiếp đến chuông thông báo của người khiếu nại..."
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="outlineBtn" onClick={() => setActiveReport(null)} disabled={submitting}>
                Hủy bỏ
              </button>
              <button
                className="primaryBtn"
                onClick={handleSaveProcess}
                disabled={submitting}
              >
                {submitting ? 'Đang lưu...' : 'Xác nhận cập nhật'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
