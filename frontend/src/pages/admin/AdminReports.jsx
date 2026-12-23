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
  const [resolution, setResolution] = useState('confirmed');
  const [penaltyRule, setPenaltyRule] = useState('none');
  const [adminNote, setAdminNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [viewingEvidence, setViewingEvidence] = useState(null);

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
    setResolution(report.resolution || (report.status === 'dismissed' ? 'rejected' : 'confirmed'));
    setPenaltyRule(report.penalty_rule_code ? `${report.penalty_rule_code}:${report.penalty_rule_tier || 'default'}` : (
      report.category === 'no_show_dispute' ? 'BR-REP-04:first' : 'BR-REP-06:minor'
    ));
    setAdminNote(report.admin_note || '');
  };

  const handleSaveProcess = async () => {
    if (!activeReport) return;
    setSubmitting(true);
    try {
      let penaltyRuleCode = null;
      let penaltyRuleTier = null;
      if (targetStatus === 'resolved' && resolution === 'confirmed' && penaltyRule !== 'none') {
        const [code, tier] = penaltyRule.split(':');
        penaltyRuleCode = code;
        penaltyRuleTier = tier || 'default';
      }

      const noteToSend = adminNote.trim() || (
        targetStatus === 'resolved'
          ? (resolution === 'confirmed' ? 'Xác nhận vi phạm quy chế. Đã áp dụng chế tài theo quy định.' : 'Đã xác minh và giải quyết khiếu nại theo quy chế hệ thống.')
          : targetStatus === 'dismissed'
          ? 'Khiếu nại không đủ bằng chứng hoặc đã được hai bên tự thương lượng.'
          : 'Ban quản trị đang tiếp nhận và liên hệ đối soát hai bên.'
      );

      await api(`/admin/reports/${activeReport.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: targetStatus,
          adminNote: noteToSend,
          resolution: targetStatus === 'resolved' ? resolution : null,
          penaltyRuleCode,
          penaltyRuleTier
        })
      });

      notify('Cập nhật trạng thái và phán quyết khiếu nại thành công!');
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
                    <b>Đối tượng bị phản ánh:</b>{' '}
                    <span style={{ color: '#b91c1c', fontWeight: 600 }}>
                      {r.target_name || r.target_contact || 'Chưa xác định'}
                    </span>
                    {(r.target_contact || r.target_phone || r.target_email) && (
                      <span style={{ color: '#64748b', marginLeft: 4 }}>
                        ({[r.target_contact, r.target_phone, r.target_email].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ')})
                      </span>
                    )}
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
                    padding: '12px 14px',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 13,
                    color: '#334155',
                    lineHeight: 1.5,
                    whiteSpace: 'pre-line'
                  }}
                >
                  <div>
                    <b>Nội dung khiếu nại:</b> {r.description}
                  </div>

                  {/* Ảnh chụp bằng chứng */}
                  {r.evidence_url && (
                    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed #cbd5e1' }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#0f766e', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>📸 Ảnh chụp bằng chứng đính kèm:</span>
                        <span style={{ fontSize: 11, fontWeight: 400, color: '#64748b' }}>(Nhấn vào ảnh để xem kích thước lớn)</span>
                      </div>
                      {r.evidence_url.startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(r.evidence_url) ? (
                        <div style={{ display: 'inline-block' }}>
                          <img
                            src={r.evidence_url}
                            alt="Ảnh chụp bằng chứng"
                            onClick={() => setViewingEvidence(r.evidence_url)}
                            style={{
                              maxWidth: 240,
                              maxHeight: 160,
                              objectFit: 'contain',
                              borderRadius: 8,
                              border: '2px solid #0f766e',
                              cursor: 'pointer',
                              background: '#fff',
                              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                              transition: 'transform 0.15s ease'
                            }}
                            title="Bấm để phóng to xem chi tiết bằng chứng"
                          />
                        </div>
                      ) : (
                        <a
                          href={r.evidence_url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#0f766e', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          🔗 Mở liên kết tài liệu bằng chứng ↗
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Ghi chú & Phán quyết của Admin nếu có */}
                {(r.admin_note || r.resolution || r.penalty_rule_code) && (
                  <div
                    style={{
                      background: r.status === 'dismissed' ? '#f8fafc' : '#f0fdf4',
                      border: `1px solid ${r.status === 'dismissed' ? '#e2e8f0' : '#bbf7d0'}`,
                      borderRadius: 8,
                      padding: '10px 14px',
                      fontSize: 13,
                      color: r.status === 'dismissed' ? '#475569' : '#166534'
                    }}
                  >
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4, flexWrap: 'wrap' }}>
                      <b>Phán quyết Admin:</b>
                      {r.resolution && (
                        <span style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 12,
                          background: r.resolution === 'confirmed' ? '#fee2e2' : r.resolution === 'rejected' ? '#e0f2fe' : '#f1f5f9',
                          color: r.resolution === 'confirmed' ? '#991b1b' : r.resolution === 'rejected' ? '#0369a1' : '#475569'
                        }}>
                          {r.resolution === 'confirmed' ? '✅ Xác nhận vi phạm' : r.resolution === 'rejected' ? '❌ Bác bỏ khiếu nại' : '⚪ Chưa đủ chứng cứ'}
                        </span>
                      )}
                      {r.penalty_rule_code && (
                        <span style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 12,
                          background: '#fef2f2',
                          color: '#b91c1c',
                          border: '1px solid #fecaca'
                        }}>
                          Trừ điểm: {r.penalty_rule_code} ({r.penalty_rule_tier})
                        </span>
                      )}
                    </div>
                    {r.admin_note && <div><b>Ghi chú:</b> {r.admin_note}</div>}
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
            style={{ maxWidth: 540, width: '100%', padding: '24px 28px', borderRadius: 16 }}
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

            <div style={{ fontSize: 13, color: '#475569', marginBottom: 14, background: '#f8fafc', padding: '10px 14px', borderRadius: 8 }}>
              <div><b>Lý do:</b> <span style={{ color: '#b91c1c', fontWeight: 600 }}>{activeReport.category}</span></div>
              <div style={{ marginTop: 4 }}>
                <b>Người khiếu nại:</b> {activeReport.reporter_name} ➔ <b>Bị phản ánh:</b>{' '}
                <span style={{ color: '#0f172a', fontWeight: 600 }}>
                  {activeReport.target_name || activeReport.target_contact}
                </span>{' '}
                {(activeReport.target_contact || activeReport.target_phone || activeReport.target_email) && (
                  <span style={{ color: '#64748b' }}>
                    ({[activeReport.target_contact, activeReport.target_phone, activeReport.target_email].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ')})
                  </span>
                )}
              </div>
              {activeReport.job_title && (
                <div style={{ marginTop: 4 }}>
                  <b>Công việc liên quan:</b> <span style={{ color: '#0f766e', fontWeight: 700 }}>{activeReport.job_title}</span>
                </div>
              )}
              {activeReport.evidence_url && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px dashed #cbd5e1', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <b>Ảnh bằng chứng:</b>
                  {activeReport.evidence_url.startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif)($|\?)/i.test(activeReport.evidence_url) ? (
                    <button
                      type="button"
                      onClick={() => setViewingEvidence(activeReport.evidence_url)}
                      style={{ border: 'none', background: '#e0f2fe', color: '#0369a1', fontWeight: 700, cursor: 'pointer', padding: '2px 8px', borderRadius: 4, fontSize: 12 }}
                    >
                      📸 Xem ảnh phóng to ↗
                    </button>
                  ) : (
                    <a href={activeReport.evidence_url} target="_blank" rel="noreferrer" style={{ color: '#0f766e', fontWeight: 600 }}>
                      🔗 Mở liên kết ↗
                    </a>
                  )}
                </div>
              )}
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
                <option value="resolved">🟢 Đã giải quyết (Đưa ra phán quyết chính thức)</option>
                <option value="reviewing">🔵 Đang xem xét & xác minh hai bên</option>
                <option value="dismissed">⚪ Bác bỏ khiếu nại (Không đủ căn cứ / Hủy)</option>
                <option value="open">🟡 Chờ tiếp nhận</option>
              </select>
            </div>

            {targetStatus === 'resolved' && (
              <>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6, color: '#0f172a' }}>
                    ⚖️ Kết luận phán quyết của Quản trị viên:
                  </label>
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14, background: '#fff' }}
                  >
                    <option value="confirmed">✅ Xác nhận vi phạm (Áp dụng chế tài trừ điểm uy tín)</option>
                    <option value="rejected">❌ Bác bỏ khiếu nại (Người bị phản ánh không có lỗi)</option>
                    <option value="insufficient">⚪ Chưa đủ căn cứ (Hòa giải hai bên / Không trừ điểm)</option>
                  </select>
                </div>

                {activeReport.category === 'no_show_dispute' ? (
                  <div style={{
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: 8,
                    padding: '10px 14px',
                    marginBottom: 14,
                    fontSize: 12,
                    lineHeight: 1.5
                  }}>
                    <strong style={{ color: '#1e40af' }}>Quy chế giải quyết tranh chấp vắng mặt:</strong>
                    {resolution === 'confirmed' ? (
                      <p style={{ color: '#b91c1c', margin: '4px 0 0' }}>
                        Xác nhận Worker vắng mặt thật mà không có lý do chính đáng. Ca làm chuyển thành <b>no_show</b>, Worker bị trừ 15 điểm (BR-REP-04).
                      </p>
                    ) : resolution === 'rejected' ? (
                      <p style={{ color: '#0f766e', margin: '4px 0 0' }}>
                        Xác định NTD báo vắng mặt sai. Hệ thống sẽ <strong>tự động phạt NTD -10 điểm (BR-REP-12)</strong> và <strong>ghi nhận hoàn thành ca (+2 điểm) cho Người lao động</strong>.
                      </p>
                    ) : (
                      <p style={{ color: '#475569', margin: '4px 0 0' }}>
                        Chưa đủ căn cứ xác minh. Đơn ứng tuyển giữ nguyên và không trừ điểm hai bên.
                      </p>
                    )}
                  </div>
                ) : resolution === 'confirmed' ? (
                  <div style={{ marginBottom: 14 }}>
                    <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6, color: '#b91c1c' }}>
                      🔨 Chọn chế tài trừ điểm uy tín (Áp dụng cho {activeReport.target_name || 'đối tượng vi phạm'}):
                    </label>
                    <select
                      value={penaltyRule}
                      onChange={(e) => setPenaltyRule(e.target.value)}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #f87171', fontSize: 13, background: '#fff' }}
                    >
                      {activeReport.target_role === 'worker' ? (
                        <>
                          <optgroup label="Chế tài Người lao động vi phạm:">
                            <option value="BR-REP-04:first">BR-REP-04 (Bùng ca lần 1): Bùng ca không đến làm (-15 điểm)</option>
                            <option value="BR-REP-04:repeat">BR-REP-04 (Bùng ca tái diễn): Bùng ca lần 2 trở lên (-25 điểm)</option>
                            <option value="BR-REP-06:minor">BR-REP-06 (Vi phạm nhẹ): Đến muộn, thái độ thiếu hợp tác (-10 điểm)</option>
                            <option value="BR-REP-06:major">BR-REP-06 (Vi phạm nặng): Bỏ về giữa ca, làm hư hỏng đồ (-25 điểm)</option>
                            <option value="BR-REP-06:severe">BR-REP-06 (Rất nghiêm trọng): Gian lận, giả mạo thông tin (-50 điểm)</option>
                          </optgroup>
                        </>
                      ) : activeReport.target_role === 'employer' ? (
                        <>
                          <optgroup label="Chế tài Nhà tuyển dụng vi phạm:">
                            <option value="BR-REP-10:unpaid">BR-REP-10 (Bùng lương): Không trả hoặc trả thiếu tiền công (-30 điểm)</option>
                            <option value="BR-REP-10:late">BR-REP-10 (Chậm trả): Chậm thanh toán tiền công quá 24h (-10 điểm)</option>
                            <option value="BR-REP-11:illegal_fee">BR-REP-11 (Thu phí trái phép): Bắt đặt cọc / thu tiền môi giới (-30 điểm)</option>
                            <option value="BR-REP-11:misleading">BR-REP-11 (Sai sự thật): Mô tả công việc sai lệch thực tế (-10 điểm)</option>
                            <option value="BR-REP-09:lt4h">BR-REP-09 (Hủy ca gấp): Hủy ca sát giờ sau khi đã nhận người (-15 điểm)</option>
                            <option value="BR-REP-12:default">BR-REP-12 (Báo sai): Báo vắng mặt sai sự thật cho NLĐ (-10 điểm)</option>
                          </optgroup>
                        </>
                      ) : (
                        <>
                          <optgroup label="Chế tài Người lao động vi phạm:">
                            <option value="BR-REP-04:first">BR-REP-04 (Bùng ca lần 1): Bùng ca không đến làm (-15 điểm)</option>
                            <option value="BR-REP-04:repeat">BR-REP-04 (Bùng ca tái diễn): Bùng ca tái phạm (-25 điểm)</option>
                            <option value="BR-REP-06:minor">BR-REP-06 (Vi phạm nhẹ): Đến muộn, thái độ kém (-10 điểm)</option>
                            <option value="BR-REP-06:major">BR-REP-06 (Vi phạm nặng): Bỏ ca, gây thiệt hại (-25 điểm)</option>
                            <option value="BR-REP-06:severe">BR-REP-06 (Nghiêm trọng): Gian lận, giả mạo (-50 điểm)</option>
                          </optgroup>
                          <optgroup label="Chế tài Nhà tuyển dụng vi phạm:">
                            <option value="BR-REP-10:unpaid">BR-REP-10 (Bùng lương): Không trả lương cho NLĐ (-30 điểm)</option>
                            <option value="BR-REP-10:late">BR-REP-10 (Chậm trả): Chậm trả công quá 24h (-10 điểm)</option>
                            <option value="BR-REP-11:illegal_fee">BR-REP-11 (Thu tiền cọc): Thu phí trái quy định (-30 điểm)</option>
                            <option value="BR-REP-11:misleading">BR-REP-11 (Sai sự thật): Tin tuyển dụng sai sự thật (-10 điểm)</option>
                            <option value="BR-REP-09:lt4h">BR-REP-09 (Hủy gấp): Hủy ca sát giờ (-15 điểm)</option>
                            <option value="BR-REP-12:default">BR-REP-12 (Báo sai): Báo vắng mặt sai (-10 điểm)</option>
                          </optgroup>
                        </>
                      )}
                      <option value="none">⚪ Không trừ điểm (Chỉ cảnh cáo / Nhắc nhở hai bên)</option>
                    </select>
                  </div>
                ) : null}
              </>
            )}

            <div style={{ marginBottom: 18 }}>
              <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6, color: '#334155' }}>
                Ghi chú & Lời phản hồi gửi các bên:
              </label>
              <textarea
                rows={4}
                placeholder="Nhập kết quả xử lý, lý do phán quyết hoặc biện pháp giải quyết. Thông báo này sẽ gửi trực tiếp đến hộp thư của người khiếu nại..."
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
                {submitting ? 'Đang lưu...' : 'Lưu phán quyết'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal phóng to xem ảnh bằng chứng */}
      {viewingEvidence && (
        <div
          className="overlay"
          onClick={() => setViewingEvidence(null)}
          style={{
            zIndex: 1500,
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
              maxWidth: '92vw',
              maxHeight: '92vh',
              background: '#0f172a',
              borderRadius: 14,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, color: '#fff' }}>
              <span style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>📸</span> Ảnh chụp bằng chứng khiếu nại của người dùng
              </span>
              <button
                type="button"
                onClick={() => setViewingEvidence(null)}
                style={{
                  border: 'none',
                  background: '#334155',
                  color: '#fff',
                  borderRadius: '50%',
                  width: 32,
                  height: 32,
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: 14
                }}
              >
                ✕
              </button>
            </div>
            <img
              src={viewingEvidence}
              alt="Bằng chứng khiếu nại"
              style={{
                maxWidth: '88vw',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: 8,
                background: '#000'
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
