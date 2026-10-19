import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api, formatMoney } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import Stat from '../../components/ui/Stat';
import { ReviewModal } from '../../components/Modals';
import ReportModal from '../../components/ReportModal';

export default function WorkerApplications() {
  const { notify } = useAuth();
  const [applications, setApplications] = useState([]);
  const [busy, setBusy] = useState(true);
  const [statusTab, setStatusTab] = useState('all'); // all, pending, accepted, completed, other
  const [reviewJob, setReviewJob] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [previewTitle, setPreviewTitle] = useState('');
  const [reportTarget, setReportTarget] = useState(null);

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

  const cancel = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn hủy đơn ứng tuyển này không?')) return;
    try {
      await api(`/applications/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' })
      });
      notify?.('Đã hủy đơn ứng tuyển.');
      load();
    } catch (e) {
      notify?.(e.message);
    }
  };

  const statusLabel = {
    pending: 'Đang chờ duyệt',
    accepted: 'Đang làm việc (Chờ NTD xác nhận hoàn thành)',
    rejected: 'Từ chối',
    cancelled: 'Đã hủy',
    completed: 'Đã hoàn thành',
    no_show: 'Không đến làm'
  };

  const statusClass = {
    pending: 'pending',
    accepted: 'open',
    rejected: 'danger',
    cancelled: 'muted',
    completed: 'open',
    no_show: 'danger'
  };

  const activeAcceptedApp = applications.find((a) => a.status === 'accepted');

  const filteredApps = applications.filter((a) => {
    if (statusTab === 'all') return true;
    if (statusTab === 'other') return ['rejected', 'cancelled', 'no_show'].includes(a.status);
    return a.status === statusTab;
  });

  return (
    <div className="container page" style={{ paddingTop: 20 }}>
      <div className="dashboardHead">
        <div>
          <div className="eyebrow small">LỊCH SỬ ỨNG TUYỂN</div>
          <h1>Đơn ứng tuyển của tôi</h1>
          <p>Theo dõi tiến trình xét duyệt từ nhà tuyển dụng theo thời gian thực.</p>
        </div>
        <Link to="/worker" className="primaryBtn" style={{ textDecoration: 'none' }}>
          Tìm thêm việc <Icon name="arrow" size={16} />
        </Link>
      </div>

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
            <b>Bạn đang thực hiện ca làm: "{activeAcceptedApp.title}" ({activeAcceptedApp.company || 'Nhà tuyển dụng'}).</b>
            <div>
              Theo quy định tránh quá tải: Sau khi làm xong và được bên Nhà tuyển dụng ấn xác nhận <b>"Hoàn thành ca"</b>, tài khoản của bạn sẽ được tự động mở khóa để nhận các ca làm việc mới!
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
          label="Đã được nhận"
          value={applications.filter((a) => a.status === 'accepted').length}
          note="chuẩn bị đi làm"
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
          Đã nhận ({applications.filter((a) => a.status === 'accepted').length})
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
          Khác (Hủy/Từ chối)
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
                {a.employer_avatar || a.employer_photo ? (
                  <div
                    style={{ position: 'relative', cursor: 'pointer', flexShrink: 0 }}
                    onClick={() => {
                      setPreviewImage(a.employer_avatar || a.employer_photo);
                      setPreviewTitle(a.company || a.employer_name || 'Nhà tuyển dụng');
                    }}
                    title="Nhấp vào để xem rõ mặt / cơ sở của Nhà tuyển dụng"
                  >
                    <img
                      src={a.employer_avatar || a.employer_photo}
                      alt={a.company}
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 12,
                        objectFit: 'cover',
                        border: '2px solid #0f766e',
                        boxShadow: '0 2px 6px rgba(15, 118, 110, 0.2)'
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
                        justifyContent: 'center'
                      }}
                      title="Xem ảnh lớn"
                    >
                      🔍
                    </span>
                  </div>
                ) : (
                  <div className="companyLogo" style={{ flexShrink: 0 }}>{(a.company || 'N').charAt(0)}</div>
                )}
                <div className="applicationMain" style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <b style={{ fontSize: 15 }}>{a.title}</b>
                    {(a.employer_avatar || a.employer_photo) && (
                      <button
                        type="button"
                        className="textBtn"
                        style={{ fontSize: 11, color: '#0f766e', padding: '1px 6px', display: 'flex', alignItems: 'center', gap: 3, fontWeight: 600 }}
                        onClick={() => {
                          setPreviewImage(a.employer_avatar || a.employer_photo);
                          setPreviewTitle(a.company || a.employer_name || 'Nhà tuyển dụng');
                        }}
                      >
                        🔍 Xem mặt NTD
                      </button>
                    )}
                  </div>
                  <span style={{ fontSize: 13, color: '#475569', display: 'block', marginTop: 2 }}>
                    Cơ sở: <b>{a.company || 'Nhà tuyển dụng'}</b> {a.employer_name && a.employer_name !== a.company ? `(${a.employer_name})` : ''} · 📍 {a.location}
                  </span>
                  <small style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginTop: 2 }}>
                    Ca: <b>{a.shift}</b> · Thu nhập: <b style={{ color: 'var(--brand)' }}>{formatMoney(a.pay)}/ca</b>
                    {(a.employer_phone || a.phone) && (
                      <span style={{ marginLeft: 8, color: '#0f766e', fontWeight: 600 }}>
                        · 📞 <a href={`tel:${a.employer_phone || a.phone}`} style={{ color: '#0f766e', textDecoration: 'none' }}>{a.employer_phone || a.phone}</a>
                      </span>
                    )}
                  </small>
                </div>
                <span className={`status ${statusClass[a.status] || 'pending'}`}>
                  {statusLabel[a.status] || a.status}
                </span>
                <div className="rowActions">
                  {a.status === 'pending' && (
                    <button className="miniBtn dangerBtn" onClick={() => cancel(a.id)}>
                      Hủy đơn
                    </button>
                  )}
                  {a.status === 'completed' && !a.my_rating_for_employer && (
                    <button className="miniBtn" style={{ background: '#ecfdf5', color: '#047857' }} onClick={() => setReviewJob(a)}>
                      ⭐ Đánh giá NTD
                    </button>
                  )}
                  <button
                    type="button"
                    className="miniBtn"
                    style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}
                    onClick={() => setReportTarget(a)}
                    title="Báo cáo vi phạm hoặc khiếu nại nhà tuyển dụng"
                  >
                    🚩 Khiếu nại
                  </button>
                </div>
              </div>

              {/* KHỐI HIỂN THỊ ĐÁNH GIÁ 2 CHIỀU KHI ĐÃ HOÀN THÀNH */}
              {a.status === 'completed' && (
                <div
                  style={{
                    marginTop: 12,
                    padding: '12px 14px',
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    fontSize: 13,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8
                  }}
                >
                  {/* Nhận xét từ Nhà tuyển dụng gửi cho Người lao động */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <span style={{ fontSize: 16 }}>🏢</span>
                    <div style={{ flex: 1 }}>
                      <span style={{ fontWeight: 600, color: '#0f172a' }}>Nhà tuyển dụng nhận xét bạn: </span>
                      {a.employer_rating_for_job ? (
                        <span>
                          <b style={{ color: '#f59e0b', marginLeft: 4 }}>
                            {'★'.repeat(a.employer_rating_for_job)}{'☆'.repeat(5 - a.employer_rating_for_job)} ({a.employer_rating_for_job}★)
                          </b>
                          <div style={{ color: '#334155', fontStyle: 'italic', marginTop: 2 }}>
                            "{a.employer_comment_for_job || 'Không có lời nhắn chi tiết.'}"
                          </div>
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>
                          (Nhà tuyển dụng chưa gửi đánh giá cho bạn trong ca này)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Đánh giá Người lao động gửi cho Nhà tuyển dụng */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, borderTop: '1px dashed #cbd5e1', paddingTop: 8 }}>
                    <span style={{ fontSize: 16 }}>👤</span>
                    <div style={{ flex: 1 }}>
                      <span style={{ fontWeight: 600, color: '#0f172a' }}>Bạn đã đánh giá NTD: </span>
                      {a.my_rating_for_employer ? (
                        <span>
                          <b style={{ color: '#f59e0b', marginLeft: 4 }}>
                            {'★'.repeat(a.my_rating_for_employer)}{'☆'.repeat(5 - a.my_rating_for_employer)} ({a.my_rating_for_employer}★)
                          </b>
                          <div style={{ color: '#334155', fontStyle: 'italic', marginTop: 2 }}>
                            "{a.my_comment_for_employer || 'Không có lời nhắn chi tiết.'}"
                          </div>
                        </span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>
                          (Bạn chưa gửi nhận xét cho Nhà tuyển dụng này)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {reviewJob && (
        <ReviewModal
          job={reviewJob}
          close={() => setReviewJob(null)}
          notify={notify}
          onDone={load}
        />
      )}

      {/* Modal phóng to ảnh Nhà tuyển dụng */}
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
                🏢 Cơ sở / Nhà tuyển dụng: {previewTitle}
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
                alt="Hình ảnh nhà tuyển dụng"
                style={{ width: '100%', height: 'auto', maxHeight: '65vh', objectFit: 'contain', display: 'block' }}
              />
            </div>
            <small style={{ color: '#0f766e', fontSize: 12, marginTop: 10, display: 'block', fontWeight: 600 }}>
              ✓ Hình ảnh đại diện / cơ sở kinh doanh chính chủ của Nhà tuyển dụng
            </small>
          </div>
        </div>
      )}

      {reportTarget && (
        <ReportModal
          isOpen={!!reportTarget}
          onClose={() => setReportTarget(null)}
          jobId={reportTarget.job_id}
          jobTitle={reportTarget.title}
          targetUserId={reportTarget.employer_id || null}
          targetName={reportTarget.company || reportTarget.employer_name || 'Nhà tuyển dụng'}
          onSuccess={() => notify('Khiếu nại của bạn đã được gửi đến BQT!')}
        />
      )}
    </div>
  );
}
