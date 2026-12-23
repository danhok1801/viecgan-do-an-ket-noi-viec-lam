import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api, formatMoney, formatWorkDate } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import Stat from '../../components/ui/Stat';
import { ReviewModal } from '../../components/Modals';
import ReportModal from '../../components/ReportModal';
import { AlertTriangle, Clock, CheckCircle, XCircle, DollarSign, ShieldAlert } from 'lucide-react';

export default function WorkerApplications() {
  const { notify, loadMe } = useAuth();
  const [applications, setApplications] = useState([]);
  const [busy, setBusy] = useState(true);
  const [statusTab, setStatusTab] = useState('all'); // all, pending, accepted, completed, other
  const [reviewJob, setReviewJob] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [previewTitle, setPreviewTitle] = useState('');
  const [reportTarget, setReportTarget] = useState(null);

  // State cho Modal hủy ca kèm tính điểm uy tín
  const [cancelModalApp, setCancelModalApp] = useState(null);
  const [cancelPreviewData, setCancelPreviewData] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelBusy, setCancelBusy] = useState(false);

  // State cho Modal khiếu nại vắng mặt (dispute no-show)
  const [disputeModalApp, setDisputeModalApp] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeBusy, setDisputeBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const d = await api('/me/applications');
      setApplications(d.applications || []);
    } catch (e) {
      notify?.(e.message || 'Không thể tải danh sách đơn.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  // Mở modal hủy ca với preview điểm trừ
  const handleOpenCancelModal = async (app) => {
    setCancelModalApp(app);
    setCancelReason('');
    setCancelPreviewData(null);
    setCancelBusy(true);

    try {
      if (app.status === 'accepted') {
        const preview = await api(`/applications/${app.id}/cancel?preview=true`, { method: 'POST' });
        setCancelPreviewData(preview);
      } else {
        setCancelPreviewData({ delta: 0, message: 'Đơn đang chờ duyệt: Hủy tự do, không bị trừ điểm uy tín.' });
      }
    } catch (err) {
      notify?.(err.message || 'Không thể tính toán mức phạt hủy ca.');
    } finally {
      setCancelBusy(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelModalApp) return;
    setCancelBusy(true);
    try {
      const res = await api(`/applications/${cancelModalApp.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: cancelReason.trim() })
      });
      notify?.(res.message || 'Đã hủy ca thành công.');
      setCancelModalApp(null);
      await load();
      await loadMe();
    } catch (err) {
      notify?.(err.message || 'Không thể hủy ca.');
    } finally {
      setCancelBusy(false);
    }
  };

  // Xử lý phản hồi vắng mặt: Đồng ý
  const handleAgreeNoShow = async (app) => {
    if (!window.confirm('Bạn có chắc chắn xác nhận vắng mặt ca làm này? Điểm uy tín sẽ bị trừ theo quy chế bùng ca (BR-REP-04).')) return;
    try {
      const res = await api(`/applications/${app.id}/no-show/response`, {
        method: 'POST',
        body: JSON.stringify({ response: 'agree' })
      });
      notify?.(res.message || 'Đã xác nhận vắng mặt ca làm.');
      await load();
      await loadMe();
    } catch (err) {
      notify?.(err.message || 'Lỗi xử lý vắng mặt.');
    }
  };

  // Gửi khiếu nại phản đối vắng mặt (dispute)
  const handleSubmitDispute = async (e) => {
    e.preventDefault();
    if (!disputeModalApp || !disputeReason.trim()) return;
    setDisputeBusy(true);
    try {
      const res = await api(`/applications/${disputeModalApp.id}/no-show/response`, {
        method: 'POST',
        body: JSON.stringify({
          response: 'dispute',
          reason: disputeReason.trim()
        })
      });
      notify?.(res.message || 'Đã gửi khiếu nại tranh chấp vắng mặt tới Ban quản trị.');
      setDisputeModalApp(null);
      await load();
      await loadMe();
    } catch (err) {
      notify?.(err.message || 'Không thể gửi khiếu nại tranh chấp.');
    } finally {
      setDisputeBusy(false);
    }
  };

  // Xác nhận đã nhận tiền công
  const handleConfirmPayment = async (app) => {
    if (!window.confirm(`Xác nhận bạn đã nhận đủ tiền công ${formatMoney(app.pay)} từ nhà tuyển dụng?`)) return;
    try {
      const res = await api(`/applications/${app.id}/confirm-payment`, { method: 'POST' });
      notify?.(res.message || 'Đã ghi nhận xác nhận tiền công thành công!');
      await load();
      await loadMe();
    } catch (err) {
      notify?.(err.message || 'Không thể xác nhận tiền công.');
    }
  };

  const statusLabel = {
    pending: 'Đang chờ duyệt',
    accepted: '💼 Đang làm việc',
    rejected: 'Từ chối',
    cancelled: 'Đã hủy',
    completed: 'Đã hoàn thành',
    no_show: 'Vắng mặt / Bùng ca',
    no_show_pending: '⚠️ Báo vắng mặt (Chờ bạn phản hồi)'
  };

  const statusClass = {
    pending: 'pending',
    accepted: 'open',
    rejected: 'danger',
    cancelled: 'muted',
    completed: 'open',
    no_show: 'danger',
    no_show_pending: 'pending'
  };

  const activeAcceptedApp = applications.find((a) => a.status === 'accepted');
  const pendingNoShowApp = applications.find((a) => a.status === 'no_show_pending');

  const filteredApps = applications.filter((a) => {
    if (statusTab === 'all') return true;
    if (statusTab === 'other') return ['rejected', 'cancelled', 'no_show', 'no_show_pending'].includes(a.status);
    return a.status === statusTab;
  });

  return (
    <div className="container page" style={{ paddingTop: 20, paddingBottom: 60 }}>
      <div className="dashboardHead">
        <div>
          <div className="eyebrow small">LỊCH SỬ ỨNG TUYỂN & CA LÀM</div>
          <h1>Đơn ứng tuyển của tôi</h1>
          <p>Theo dõi tiến trình ca làm việc và phản hồi tranh chấp uy tín theo thời gian thực.</p>
        </div>
        <Link to="/worker" className="primaryBtn" style={{ textDecoration: 'none' }}>
          Tìm thêm việc <Icon name="arrow" size={16} />
        </Link>
      </div>

      {/* BANNER KHẨN: TRANH CHẤP BÁO VẮNG MẶT */}
      {pendingNoShowApp && (
        <div
          style={{
            background: '#fff1f2',
            border: '2px solid #f43f5e',
            borderRadius: 14,
            padding: '16px 20px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 14,
            boxShadow: '0 4px 14px rgba(244, 63, 94, 0.15)'
          }}
        >
          <ShieldAlert size={28} color="#e11d48" className="shrink-0" style={{ marginTop: 2 }} />
          <div style={{ flex: 1, fontSize: 14, color: '#881337', lineHeight: 1.5 }}>
            <b style={{ fontSize: 16 }}>⚠️ YÊU CẦU PHẢN HỒI VẮNG MẶT: Ca "{pendingNoShowApp.title}"</b>
            <div style={{ marginTop: 4 }}>
              Nhà tuyển dụng <b>{pendingNoShowApp.company || 'Đối tác'}</b> vừa báo bạn vắng mặt ca này.
              Theo quy định BR-REP-04, bạn có <b>24 giờ</b> để phản hồi. Nếu bạn thực tế có đi làm, hãy bấm "Khiếu nại / Tôi có đi làm" để Ban quản trị bảo vệ quyền lợi.
            </div>
            <div style={{ marginTop: 12, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="primaryBtn"
                style={{ background: '#e11d48', borderColor: '#be123c' }}
                onClick={() => {
                  setDisputeModalApp(pendingNoShowApp);
                  setDisputeReason('');
                }}
              >
                🛡️ Khiếu nại / Tôi có đi làm
              </button>
              <button
                type="button"
                className="outlineBtn"
                style={{ background: '#ffffff', color: '#881337', borderColor: '#f43f5e' }}
                onClick={() => handleAgreeNoShow(pendingNoShowApp)}
              >
                Xác nhận vắng mặt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Banner thông báo quy tắc 1 ca làm tại 1 thời điểm */}
      {activeAcceptedApp && (
        <div
          style={{
            background: '#fef3c7',
            border: '1px solid #f59e0b',
            borderRadius: 12,
            padding: '14px 18px',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 12
          }}
        >
          <span style={{ fontSize: 24 }}>⏳</span>
          <div style={{ flex: 1, fontSize: 13, color: '#92400e', lineHeight: 1.5 }}>
            <b>Bạn đang có ca làm việc: "{activeAcceptedApp.title}" ({activeAcceptedApp.company || 'Nhà tuyển dụng'}).</b>
            <div>
              Sau khi ca kết thúc và được Nhà tuyển dụng xác nhận <b>"Hoàn thành ca"</b>, tài khoản của bạn sẽ được cộng <b>+2 điểm uy tín</b> và tự động mở khóa để nhận các ca làm việc mới!
            </div>
          </div>
        </div>
      )}

      {/* Thống kê nhanh */}
      <div className="statGrid">
        <Stat label="Tổng số đơn" value={applications.length} note="tất cả lịch sử" />
        <Stat
          label="Đang chờ duyệt"
          value={applications.filter((a) => a.status === 'pending').length}
          note="nhà tuyển dụng đang xem"
        />
        <Stat
          label="Đang làm việc"
          value={applications.filter((a) => a.status === 'accepted').length}
          note="đang thực hiện ca"
        />
        <Stat
          label="Hoàn thành ca"
          value={applications.filter((a) => a.status === 'completed').length}
          note="sẵn sàng đánh giá"
        />
      </div>

      {/* Tabs lọc trạng thái */}
      <div className="adminTabs" style={{ marginTop: 24, marginBottom: 16 }}>
        <button
          type="button"
          className={statusTab === 'all' ? 'selected' : ''}
          onClick={() => setStatusTab('all')}
        >
          Tất cả ({applications.length})
        </button>
        <button
          type="button"
          className={statusTab === 'pending' ? 'selected' : ''}
          onClick={() => setStatusTab('pending')}
        >
          Đang chờ ({applications.filter((a) => a.status === 'pending').length})
        </button>
        <button
          type="button"
          className={statusTab === 'accepted' ? 'selected' : ''}
          onClick={() => setStatusTab('accepted')}
        >
          Đang làm việc ({applications.filter((a) => a.status === 'accepted').length})
        </button>
        <button
          type="button"
          className={statusTab === 'completed' ? 'selected' : ''}
          onClick={() => setStatusTab('completed')}
        >
          Đã xong ({applications.filter((a) => a.status === 'completed').length})
        </button>
        <button
          type="button"
          className={statusTab === 'other' ? 'selected' : ''}
          onClick={() => setStatusTab('other')}
        >
          Khác (Hủy/Vắng mặt)
        </button>
      </div>

      {/* Danh sách đơn */}
      <div className="panel">
        {busy ? (
          <div className="emptyState">
            <div className="loadingBar" />
            <p>Đang tải danh sách đơn ứng tuyển...</p>
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="emptyState" style={{ padding: '36px 16px' }}>
            <span style={{ fontSize: 32 }}>📄</span>
            <b>Không có đơn ứng tuyển nào trong mục này.</b>
            <p>Tìm các ca làm ngắn hạn phù hợp xung quanh bạn và nộp đơn ngay.</p>
            <Link to="/worker" className="textBtn" style={{ textDecoration: 'none', marginTop: 8 }}>
              Xem việc gần bạn <Icon name="arrow" size={15} />
            </Link>
          </div>
        ) : (
          filteredApps.map((a) => (
            <div className="application" key={a.id} style={{ display: 'block', padding: '16px 18px', borderBottom: '1px solid var(--line)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                {a.business_photo || a.employer_business_photo ? (
                  <div
                    style={{ position: 'relative', cursor: 'pointer', flexShrink: 0 }}
                    onClick={() => {
                      setPreviewImage(a.business_photo || a.employer_business_photo);
                      setPreviewTitle(`Ảnh cơ sở: ${a.company || 'Cơ sở kinh doanh'}`);
                    }}
                    title="Nhấp vào để xem ảnh cơ sở kinh doanh / quán"
                  >
                    <img
                      src={a.business_photo || a.employer_business_photo}
                      alt={a.company}
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 12,
                        objectFit: 'cover',
                        border: '2px solid #0f766e',
                        boxShadow: '0 2px 6px rgba(15, 118, 110, 0.2)'
                      }}
                    />
                  </div>
                ) : (
                  <div className="companyLogo" style={{ flexShrink: 0, width: 56, height: 56, borderRadius: 12 }}>
                    {(a.company || 'N').charAt(0)}
                  </div>
                )}
                <div className="applicationMain" style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <b style={{ fontSize: 15 }}>{a.title}</b>
                    {(a.employer_photo || a.employer_avatar) && (
                      <button
                        type="button"
                        className="textBtn"
                        style={{
                          fontSize: 11.5,
                          color: '#0f766e',
                          padding: '2px 8px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontWeight: 600,
                          background: '#f0fdfa',
                          border: '1px solid #ccfbf1',
                          borderRadius: 6,
                          cursor: 'pointer'
                        }}
                        onClick={() => {
                          setPreviewImage(a.employer_photo || a.employer_avatar);
                          setPreviewTitle(`Ảnh chân dung nhà tuyển dụng: ${a.employer_name || a.company || 'Nhà tuyển dụng'}`);
                        }}
                        title="Xem ảnh chân dung (áo sơ mi có cổ) của nhà tuyển dụng"
                      >
                        👔 Xem ảnh nhà tuyển dụng
                      </button>
                    )}
                  </div>
                  <span style={{ fontSize: 13, color: '#475569', display: 'block', marginTop: 2 }}>
                    Cơ sở: <b>{a.company || 'Nhà tuyển dụng'}</b> {a.employer_name && a.employer_name !== a.company ? `(${a.employer_name})` : ''} · 📍 {a.location}
                  </span>
                  <small style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginTop: 2 }}>
                    <span style={{ color: '#0f766e', fontWeight: 700, marginRight: 8 }}>
                      📅 Ngày làm: {formatWorkDate(a.shift_start_at, a.shift)}
                    </span>
                    · Ca: <b>{a.shift}</b> · Thu nhập: <b style={{ color: 'var(--brand)' }}>{formatMoney(a.pay)}/ca</b>
                    {(a.employer_phone || a.phone) && (
                      <span style={{ marginLeft: 8, color: '#0f766e', fontWeight: 600 }}>
                        · 📞 <a href={`tel:${a.employer_phone || a.phone}`} style={{ color: '#0f766e', textDecoration: 'none' }}>{a.employer_phone || a.phone}</a>
                      </span>
                    )}
                  </small>
                </div>

                <span className={`status ${statusClass[a.status] || 'pending'}`} style={{ whiteSpace: 'nowrap' }}>
                  {statusLabel[a.status] || a.status}
                </span>

                <div className="rowActions">
                  {/* Nút hủy đơn (có tính điểm uy tín) */}
                  {(a.status === 'pending' || a.status === 'accepted') && (
                    <button className="miniBtn dangerBtn" onClick={() => handleOpenCancelModal(a)}>
                      {a.status === 'accepted' ? 'Hủy ca đã nhận' : 'Hủy đơn'}
                    </button>
                  )}

                  {/* Nút phản hồi tranh chấp vắng mặt */}
                  {a.status === 'no_show_pending' && (
                    <button
                      className="miniBtn"
                      style={{ background: '#f43f5e', color: '#ffffff', fontWeight: 700 }}
                      onClick={() => {
                        setDisputeModalApp(a);
                        setDisputeReason('');
                      }}
                    >
                      🛡️ Khiếu nại
                    </button>
                  )}

                  {/* Nút xác nhận nhận tiền công */}
                  {a.status === 'completed' && !a.worker_paid_confirmed_at && (
                    <button
                      className="miniBtn"
                      style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', fontWeight: 600 }}
                      onClick={() => handleConfirmPayment(a)}
                      title="Xác nhận đã nhận đủ tiền công (thưởng điểm uy tín cho NTD)"
                    >
                      💰 Đã nhận lương
                    </button>
                  )}

                  {/* Nút đánh giá NTD */}
                  {a.status === 'completed' && !a.my_rating_for_employer && (
                    <button className="miniBtn" style={{ background: '#ecfdf5', color: '#047857' }} onClick={() => setReviewJob(a)}>
                      ⭐ Đánh giá NTD
                    </button>
                  )}

                  {['accepted', 'completed', 'no_show'].includes(a.status) && (
                    <button
                      type="button"
                      className="miniBtn"
                      style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}
                      onClick={() => setReportTarget(a)}
                      title="Báo cáo vi phạm hoặc khiếu nại nhà tuyển dụng của ca làm này"
                    >
                      🚩 Khiếu nại NTD
                    </button>
                  )}
                </div>
              </div>

              {/* Tag đã nhận tiền công */}
              {a.status === 'completed' && a.worker_paid_confirmed_at && (
                <div style={{ marginTop: 8, fontSize: 12, color: '#15803d', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle size={14} /> Bạn đã xác nhận nhận đủ tiền công ca này.
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Modal Xem Trước & Hủy Ca Làm Việc (Quy chế Uy tín BR-REP-03) */}
      {cancelModalApp && (
        <div className="overlay" onClick={() => setCancelModalApp(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="modalHead">
              <div>
                <h2>{cancelModalApp.status === 'accepted' ? 'Hủy ca làm việc đã nhận' : 'Hủy đơn ứng tuyển'}</h2>
                <p>Ca làm: {cancelModalApp.title}</p>
              </div>
              <button className="iconBtn" onClick={() => setCancelModalApp(null)}>✕</button>
            </div>

            <div style={{ marginTop: 16 }}>
              {cancelBusy && !cancelPreviewData ? (
                <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--muted)' }}>Đang tính toán mốc giờ uy tín...</div>
              ) : cancelPreviewData ? (
                <div>
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 10,
                      background: cancelPreviewData.delta === 0 ? '#f0fdf4' : cancelPreviewData.delta === -5 ? '#fffbeb' : '#fef2f2',
                      border: `1px solid ${cancelPreviewData.delta === 0 ? '#bbf7d0' : cancelPreviewData.delta === -5 ? '#fde68a' : '#fecaca'}`,
                      color: cancelPreviewData.delta === 0 ? '#166534' : cancelPreviewData.delta === -5 ? '#92400e' : '#991b1b',
                      fontSize: 13,
                      marginBottom: 16
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
                      {cancelPreviewData.delta === 0 ? '✓ Hủy ca miễn phạt' : `⚠️ Cảnh báo trừ ${Math.abs(cancelPreviewData.delta)} điểm uy tín`}
                    </div>
                    <div>{cancelPreviewData.message}</div>
                    {cancelPreviewData.hoursRemaining !== null && cancelPreviewData.hoursRemaining !== undefined && (
                      <div style={{ marginTop: 6, fontSize: 12, opacity: 0.9 }}>
                        ⏱️ Thời gian còn lại trước giờ ca bắt đầu: <b>{cancelPreviewData.hoursRemaining} giờ</b>.
                      </div>
                    )}
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                      Lý do hủy ca (sẽ thông báo tới nhà tuyển dụng)
                    </label>
                    <textarea
                      rows={3}
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Nhập lý do hủy ca (ốm đột xuất, việc bận gia đình,...)"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14 }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                    <button type="button" className="outlineBtn" onClick={() => setCancelModalApp(null)}>
                      Suy nghĩ lại
                    </button>
                    <button
                      type="button"
                      className="primaryBtn"
                      style={{ background: cancelPreviewData.delta < 0 ? '#e11d48' : '#0f766e', borderColor: cancelPreviewData.delta < 0 ? '#be123c' : '#0f766e' }}
                      disabled={cancelBusy}
                      onClick={handleConfirmCancel}
                    >
                      {cancelBusy ? 'Đang hủy...' : 'Xác nhận hủy'}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Modal Khiếu Nại Tranh Chấp Vắng Mặt */}
      {disputeModalApp && (
        <div className="overlay" onClick={() => setDisputeModalApp(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modalHead">
              <div>
                <h2>Khiếu nại tranh chấp vắng mặt</h2>
                <p>Ca làm: {disputeModalApp.title}</p>
              </div>
              <button className="iconBtn" onClick={() => setDisputeModalApp(null)}>✕</button>
            </div>

            <form onSubmit={handleSubmitDispute} style={{ marginTop: 16 }}>
              <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, fontSize: 13, marginBottom: 16, border: '1px solid #e2e8f0', color: '#334155' }}>
                Ban quản trị sẽ đối chiếu vị trí, lịch sử tin nhắn hoặc gọi điện trực tiếp cho hai bên để xác minh. Nếu bạn đúng, NTD sẽ bị phạt 10 điểm (BR-REP-12) và bạn được cộng 2 điểm hoàn thành ca.
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                  Trình bày chi tiết việc bạn có mặt tại ca làm <span style={{ color: '#e11d48' }}>*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder="Tôi có đến địa điểm lúc mấy giờ, đã gặp ai, hoặc liên hệ qua điện thoại ra sao..."
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14 }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="outlineBtn" onClick={() => setDisputeModalApp(null)}>
                  Đóng
                </button>
                <button type="submit" className="primaryBtn" disabled={disputeBusy || !disputeReason.trim()}>
                  {disputeBusy ? 'Đang gửi...' : 'Gửi khiếu nại tới BQT'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal phóng to ảnh */}
      {previewImage && (
        <div className="overlay" onClick={() => setPreviewImage(null)}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 480,
              width: '92%',
              padding: '22px',
              borderRadius: 16,
              background: '#ffffff',
              boxShadow: '0 20px 45px rgba(0,0,0,0.22)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
                borderBottom: '1px solid #e2e8f0',
                paddingBottom: 10
              }}
            >
              <div>
                <b style={{ fontSize: 15, color: '#0f172a' }}>{previewTitle || 'Hình ảnh xác thực'}</b>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                  Ảnh chân dung có cổ đối chiếu người sử dụng lao động khi đến làm việc
                </div>
              </div>
              <button
                type="button"
                className="iconBtn"
                onClick={() => setPreviewImage(null)}
                style={{ fontSize: 16, cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <div style={{ textAlign: 'center', background: '#f8fafc', borderRadius: 12, padding: 12, border: '1px solid #f1f5f9' }}>
              <img
                src={previewImage}
                alt={previewTitle || 'Ảnh'}
                style={{
                  maxWidth: '100%',
                  maxHeight: '62vh',
                  objectFit: 'contain',
                  borderRadius: 10,
                  display: 'block',
                  margin: '0 auto',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.06)'
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button
                type="button"
                className="primaryBtn"
                onClick={() => setPreviewImage(null)}
                style={{ padding: '8px 20px', fontSize: 13 }}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal đánh giá NTD */}
      {reviewJob && (
        <ReviewModal
          job={reviewJob}
          close={() => setReviewJob(null)}
          notify={notify}
          onSaved={() => {
            setReviewJob(null);
            load();
            loadMe();
          }}
        />
      )}

      {/* Modal báo cáo/khiếu nại */}
      {reportTarget && (
        <ReportModal
          isOpen={!!reportTarget}
          onClose={() => setReportTarget(null)}
          targetUserId={reportTarget.employer_id}
          targetName={reportTarget.company || reportTarget.employer_name}
          targetPhone={reportTarget.employer_phone || reportTarget.phone || ''}
          targetEmail={reportTarget.employer_email || ''}
          jobId={reportTarget.job_id}
          jobTitle={reportTarget.title}
          onSuccess={() => notify?.('Đã gửi khiếu nại đến Ban Quản Trị thành công!')}
        />
      )}
    </div>
  );
}
