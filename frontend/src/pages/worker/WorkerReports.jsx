import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import ReportModal from '../../components/ReportModal';

export default function WorkerReports() {
  const { notify } = useAuth();
  const [reports, setReports] = useState([]);
  const [busy, setBusy] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api('/reports/my');
      setReports(res.reports || []);
    } catch (e) {
      notify?.(e.message || 'Không thể tải danh sách khiếu nại.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = reports.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'open') return r.status === 'open' || r.status === 'reviewing';
    return r.status === filter;
  });

  return (
    <div className="container page" style={{ paddingTop: 20 }}>
      <div className="dashboardHead" style={{ marginBottom: 20 }}>
        <div>
          <div className="eyebrow small" style={{ color: '#b91c1c' }}>BẢO VỆ QUYỀN LỢI NGƯỜI LAO ĐỘNG</div>
          <h1>Báo cáo & Khiếu nại</h1>
          <p>
            Theo dõi tiến độ xử lý các khiếu nại về bùng lương, tin sai sự thật hoặc quấy rối. Ban quản trị sẽ phản hồi và hỗ trợ bạn.
          </p>
        </div>
        <button
          className="primaryBtn dangerBtn"
          onClick={() => setShowCreateModal(true)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Icon name="shield" size={16} /> Gửi khiếu nại mới
        </button>
      </div>

      {/* Tabs lọc */}
      <div className="adminTabs" style={{ marginBottom: 20 }}>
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
          Đang xử lý ({reports.filter((r) => r.status === 'open' || r.status === 'reviewing').length})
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

      {/* Danh sách khiếu nại */}
      {busy ? (
        <div className="emptyState" style={{ padding: '40px 0' }}>
          <div className="loadingBar" />
          <p>Đang tải danh sách khiếu nại...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="emptyState" style={{ padding: '48px 16px', background: '#fff', borderRadius: 14, border: '1px solid var(--line)' }}>
          <span style={{ fontSize: 36 }}>🛡️</span>
          <b style={{ fontSize: 16, marginTop: 8 }}>Chưa có báo cáo hoặc khiếu nại nào.</b>
          <p style={{ color: 'var(--muted)', marginTop: 4 }}>
            Nếu bạn gặp sự cố khi nhận việc (bùng công, bắt đặt cọc, thông tin sai sự thật), hãy bấm nút gửi khiếu nại để Ban quản trị can thiệp bảo vệ bạn.
          </p>
          <button
            className="primaryBtn dangerBtn"
            onClick={() => setShowCreateModal(true)}
            style={{ marginTop: 14 }}
          >
            Tạo khiếu nại ngay
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 40 }}>
          {filtered.map((r) => {
            const statusConfig = {
              open: { label: '🟡 Chờ tiếp nhận', bg: '#fef3c7', text: '#92400e', border: '#fde68a' },
              reviewing: { label: '🔵 Đang xác minh', bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
              resolved: { label: '🟢 Đã giải quyết', bg: '#f0fdf4', text: '#166534', border: '#bbf7d0' },
              dismissed: { label: '⚪ Đã bác bỏ', bg: '#f8fafc', text: '#475569', border: '#e2e8f0' }
            }[r.status] || { label: r.status, bg: '#f1f5f9', text: '#334155', border: '#cbd5e1' };

            return (
              <div
                key={r.id}
                style={{
                  background: '#ffffff',
                  borderRadius: 14,
                  border: '1px solid #e2e8f0',
                  padding: '20px 24px',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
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
                      <span style={{ fontSize: 12, color: '#64748b' }}>
                        Mã khiếu nại: #{r.id} · Gửi lúc: {new Date(r.created_at).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <h3 style={{ fontSize: 17, margin: '8px 0 4px 0', color: '#b91c1c' }}>
                      🚩 {r.category}
                    </h3>
                  </div>
                </div>

                <div style={{ fontSize: 13, color: '#334155', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                  {r.job_title && (
                    <div>
                      <b>📌 Công việc liên quan:</b> <span style={{ color: '#0f172a', fontWeight: 600 }}>{r.job_title}</span>
                    </div>
                  )}
                  {r.target_name && (
                    <div>
                      <b>🏢 Nhà tuyển dụng bị khiếu nại:</b> <span style={{ color: '#0f172a', fontWeight: 600 }}>{r.target_name}</span>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    background: '#f8fafc',
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: '1px solid #e2e8f0',
                    fontSize: 13,
                    color: '#334155',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-line',
                    marginBottom: 12
                  }}
                >
                  <b>Nội dung bạn đã gửi:</b>
                  <p style={{ margin: '4px 0 0 0' }}>{r.description}</p>
                  {r.evidence_url && (
                    <div style={{ marginTop: 8 }}>
                      <a
                        href={r.evidence_url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: 'var(--brand)', textDecoration: 'none', fontWeight: 600 }}
                      >
                        🔗 Xem liên kết bằng chứng đính kèm ↗
                      </a>
                    </div>
                  )}
                </div>

                {/* Hộp phản hồi từ Ban Quản Trị */}
                {r.admin_note ? (
                  <div
                    style={{
                      background: '#f0fdf4',
                      border: '1px solid #86efac',
                      borderRadius: 10,
                      padding: '12px 16px',
                      fontSize: 13,
                      color: '#166534'
                    }}
                  >
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <span>🛡️</span> Phản hồi từ Ban Quản Trị Hệ Thống:
                    </div>
                    <div style={{ lineHeight: 1.5 }}>{r.admin_note}</div>
                  </div>
                ) : (
                  <div
                    style={{
                      background: '#fffbeb',
                      border: '1px solid #fde68a',
                      borderRadius: 10,
                      padding: '10px 14px',
                      fontSize: 12,
                      color: '#92400e'
                    }}
                  >
                    ⏳ Khiếu nại đang được chuyển đến Quản trị viên để tiến hành xác minh liên hệ với hai bên. Kết quả giải quyết sẽ hiển thị tại đây và gửi qua thông báo cho bạn.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal tạo khiếu nại mới */}
      <ReportModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={load}
      />
    </div>
  );
}
