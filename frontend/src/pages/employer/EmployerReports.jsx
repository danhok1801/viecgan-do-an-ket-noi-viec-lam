import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';

export default function EmployerReports() {
  const navigate = useNavigate();
  const { notify } = useAuth();
  const [reports, setReports] = useState([]);
  const [busy, setBusy] = useState(true);
  const [filter, setFilter] = useState('all');
  const [viewingPhoto, setViewingPhoto] = useState(null);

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
          <div className="eyebrow small" style={{ color: '#b91c1c' }}>QUẢN LÝ KỶ LUẬT & TRANH CHẤP</div>
          <h1>Lịch sử Khiếu nại ứng viên</h1>
          <p>
            Theo dõi tiến độ xử lý và phán quyết trừ điểm uy tín từ Ban Quản trị. Khiếu nại chỉ được gửi trực tiếp tại ứng viên trong ca làm việc của cơ sở.
          </p>
        </div>
        <button
          className="outlineBtn"
          onClick={() => navigate('/employer/candidates')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Icon name="users" size={16} /> Danh sách ứng viên ca làm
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
          <p>Đang tải danh sách khiếu nại ứng viên...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="emptyState" style={{ padding: '48px 16px', background: '#fff', borderRadius: 14, border: '1px solid var(--line)' }}>
          <span style={{ fontSize: 36 }}>📋</span>
          <b style={{ fontSize: 16, marginTop: 8 }}>Chưa có báo cáo hoặc khiếu nại nào từ phía cơ sở.</b>
          <p style={{ color: 'var(--muted)', marginTop: 4, maxWidth: 520, lineHeight: 1.5 }}>
            Khiếu nại ứng viên chỉ có thể được tạo trực tiếp tại ca làm việc mà ứng viên đã được bạn tuyển dụng/nhận việc. Vui lòng vào trang Quản lý ứng viên để gửi khiếu nại nếu phát sinh vi phạm.
          </p>
          <button
            className="primaryBtn"
            onClick={() => navigate('/employer/candidates')}
            style={{ marginTop: 14 }}
          >
            👥 Quản lý ứng viên các ca làm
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
                  {(r.target_name || r.target_contact) && (
                    <div>
                      <b>👤 Đối tượng tố cáo:</b>{' '}
                      <span style={{ color: '#0f172a', fontWeight: 600 }}>{r.target_name || r.target_contact}</span>
                      {r.target_contact && r.target_name && (
                        <span style={{ color: '#64748b', marginLeft: 4 }}>({r.target_contact})</span>
                      )}
                      {r.target_phone && !r.target_contact && (
                        <span style={{ color: '#64748b', marginLeft: 4 }}>(SĐT: {r.target_phone})</span>
                      )}
                    </div>
                  )}
                  {r.job_title && (
                    <div>
                      <b>📌 Ca làm việc liên quan:</b> <span style={{ color: '#0f172a', fontWeight: 600 }}>{r.job_title}</span>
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
                  <b>Nội dung cơ sở báo cáo:</b>
                  <p style={{ margin: '4px 0 0 0' }}>{r.description}</p>
                  {r.evidence_url && (
                    <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px dashed #cbd5e1' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#0f766e', marginBottom: 6 }}>
                        📸 Ảnh chụp bằng chứng đã gửi:
                      </div>
                      {r.evidence_url.startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(r.evidence_url) ? (
                        <img
                          src={r.evidence_url}
                          alt="Bằng chứng khiếu nại"
                          onClick={() => setViewingPhoto(r.evidence_url)}
                          style={{
                            maxWidth: 200,
                            maxHeight: 140,
                            objectFit: 'contain',
                            borderRadius: 8,
                            border: '1px solid #cbd5e1',
                            cursor: 'pointer',
                            background: '#fff',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.06)'
                          }}
                          title="Bấm để xem ảnh phóng to"
                        />
                      ) : (
                        <a
                          href={r.evidence_url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: 'var(--brand)', textDecoration: 'none', fontWeight: 600 }}
                        >
                          🔗 Xem liên kết bằng chứng đính kèm ↗
                        </a>
                      )}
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
                      <span>🛡️</span> Phản hồi xử lý từ Ban Quản Trị:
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
                    ⏳ Quản trị viên đang thụ lý và liên hệ với ứng viên để kiểm tra đối chiếu. Nếu có hành vi bùng ca hoặc gian lận, ứng viên sẽ bị trừ điểm uy tín hoặc khóa tài khoản.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal xem ảnh chụp bằng chứng phóng to */}
      {viewingPhoto && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 20
          }}
          onClick={() => setViewingPhoto(null)}
        >
          <div
            style={{
              position: 'relative',
              maxWidth: '90vw',
              maxHeight: '90vh',
              background: '#0f172a',
              borderRadius: 12,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center', marginBottom: 8, color: '#fff' }}>
              <span style={{ fontWeight: 600, fontSize: 14 }}>📸 Ảnh chụp bằng chứng</span>
              <button
                type="button"
                onClick={() => setViewingPhoto(null)}
                style={{
                  background: '#334155',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 10px',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                ✕ Đóng
              </button>
            </div>
            <img
              src={viewingPhoto}
              alt="Ảnh bằng chứng"
              style={{
                maxWidth: '100%',
                maxHeight: 'calc(90vh - 60px)',
                objectFit: 'contain',
                borderRadius: 8
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
