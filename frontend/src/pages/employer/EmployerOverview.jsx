import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api, formatMoney, toJob } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import Stat from '../../components/ui/Stat';
import { CandidateModal } from '../../components/Modals';

export default function EmployerOverview({ onOpenPost, refreshKey }) {
  const { user, notify } = useAuth();
  const [applications, setApplications] = useState([]);
  const [myJobs, setMyJobs] = useState([]);
  const [busy, setBusy] = useState(true);
  const [candidate, setCandidate] = useState(null);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const [a, j] = await Promise.all([
        api('/employer/applications'),
        api('/employer/jobs')
      ]);
      setApplications(a.applications || []);
      setMyJobs((j.jobs || []).map(toJob));
    } catch (e) {
      notify?.(e.message || 'Lỗi khi tải dữ liệu.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const handleOpenPost = () => {
    if (user?.role === 'employer' && (!user?.is_verified || user?.verification_status !== 'approved')) {
      notify?.('Tài khoản của bạn đang chờ Admin duyệt hồ sơ (ảnh chân dung áo có cổ & CCCD). Vui lòng đợi xét duyệt trước khi đăng tin!');
      return;
    }
    onOpenPost?.();
  };

  const act = async (id, status) => {
    try {
      await api(`/applications/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      notify?.(status === 'accepted' ? 'Đã nhận ứng viên vào ca làm!' : 'Đã từ chối ứng viên.');
      await load();
    } catch (e) {
      notify?.(e.message);
    }
  };

  const pendingApps = applications.filter((a) => a.status === 'pending');
  const openJobs = myJobs.filter((j) => j.status === 'open');
  const filledJobs = myJobs.filter((j) => j.status === 'filled');

  const isPendingApproval = user?.role === 'employer' && user?.verification_status !== 'approved';

  return (
    <div
      className="container"
      style={{
        height: '100%',
        maxHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        padding: '16px 20px 20px',
        boxSizing: 'border-box',
        overflow: 'hidden'
      }}
    >
      {/* THÔNG BÁO TRẠNG THÁI DUYỆT HỒ SƠ */}
      {isPendingApproval && (
        <div
          style={{
            background: user?.verification_status === 'rejected' ? '#fef2f2' : '#fffbeb',
            border: `1px solid ${user?.verification_status === 'rejected' ? '#fecaca' : '#fde68a'}`,
            borderRadius: 10,
            padding: '10px 16px',
            marginBottom: 12,
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            flexShrink: 0
          }}
        >
          <span style={{ fontSize: 22 }}>{user?.verification_status === 'rejected' ? '❌' : '⏳'}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 13.5, color: user?.verification_status === 'rejected' ? '#991b1b' : '#92400e', marginBottom: 2 }}>
              {user?.verification_status === 'rejected' ? 'Hồ sơ nhà tuyển dụng chưa được duyệt' : 'Hồ sơ đang chờ Quản trị viên xét duyệt'}
            </div>
            <div style={{ fontSize: 12, color: user?.verification_status === 'rejected' ? '#b91c1c' : '#78350f', lineHeight: 1.4 }}>
              {user?.verification_status === 'rejected'
                ? 'Ảnh chân dung áo có cổ hoặc giấy tờ CCCD của bạn chưa hợp lệ. Vui lòng bấm vào biểu tượng Hỗ trợ ở góc phải để liên hệ Admin giải quyết.'
                : 'Hệ thống đang đối chiếu ảnh chân dung áo có cổ với CCCD. Sau khi Admin phê duyệt, tính năng đăng tin sẽ tự động mở.'}
            </div>
          </div>
        </div>
      )}

      {/* Header Dashboard */}
      <div className="dashboardHead" style={{ marginBottom: 12, flexShrink: 0, alignItems: 'center' }}>
        <div>
          <div className="eyebrow small" style={{ fontSize: 11, letterSpacing: '1px', marginBottom: 2 }}>BẢNG ĐIỀU KHIỂN NHÀ TUYỂN DỤNG</div>
          <h1 style={{ fontSize: 22, margin: '2px 0 4px', fontWeight: 800, letterSpacing: '-0.5px' }}>Tổng quan hôm nay</h1>
          <p style={{ fontSize: 12, color: 'var(--muted)', margin: 0 }}>Xem nhanh việc cần xử lý gấp: ứng viên chờ duyệt, ca làm sắp đến và tin đang tuyển.</p>
        </div>
        <div className="rowActions" style={{ gap: 8 }}>
          <Link to="/employer/jobs" className="outlineBtn" style={{ textDecoration: 'none', padding: '8px 14px', fontSize: 12.5, borderRadius: 8 }}>
            Quản lý tin đăng
          </Link>
          <button
            className={`primaryBtn ${isPendingApproval ? 'disabledBtn' : ''}`}
            onClick={handleOpenPost}
            title={isPendingApproval ? 'Tài khoản cần được Admin duyệt trước khi đăng việc' : 'Đăng việc mới'}
            style={{
              padding: '8px 14px',
              fontSize: 12.5,
              borderRadius: 8,
              background: 'var(--orange)',
              ...(isPendingApproval ? { opacity: 0.7, cursor: 'not-allowed' } : {})
            }}
          >
            <Icon name="plus" size={16} /> Đăng việc mới
          </button>
        </div>
      </div>

      {/* Thống kê 4 con số */}
      <div className="statGrid" style={{ marginBottom: 14, flexShrink: 0, gap: 12, gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <Stat
          label="Tin đang mở tuyển"
          value={openJobs.length}
          note="đang nhận hồ sơ"
        />
        <Stat
          label="Ứng viên chờ duyệt"
          value={pendingApps.length}
          note={pendingApps.length > 0 ? 'cần phản hồi ngay' : 'đã xử lý hết'}
        />
        <Stat
          label="Ca đã đủ người"
          value={filledJobs.length}
          note="chuẩn bị hoàn thành"
        />
        <Stat
          label="Ca đã hoàn thành"
          value={myJobs.filter((j) => j.status === 'completed').length}
          note="tổng ca làm xong"
        />
      </div>

      {/* 2 Cột danh sách co dãn fit chiều cao */}
      <div
        className="dashboardGrid"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: '1.4fr 1fr',
          gap: 16,
          marginTop: 0,
          overflow: 'hidden'
        }}
      >
        {/* Cột trái: Ứng viên cần duyệt gấp */}
        <section
          className="panel"
          style={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            padding: '16px 18px',
            borderRadius: 14,
            overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}
        >
          <div className="panelHead" style={{ marginBottom: 10, flexShrink: 0 }}>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>Ứng viên chờ duyệt ({pendingApps.length})</h2>
              <p style={{ fontSize: 11.5, color: 'var(--muted)', margin: '2px 0 0' }}>Phản hồi nhanh giúp ứng viên chủ động nhận việc và không hủy đơn.</p>
            </div>
            <Link to="/employer/candidates" className="textBtn" style={{ textDecoration: 'none', fontSize: 12 }}>
              Xem tất cả <Icon name="arrow" size={14} />
            </Link>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', paddingRight: 6 }}>
            {busy ? (
              <div className="emptyState" style={{ padding: '24px 0' }}>
                <div className="loadingBar" />
                <p>Đang tải ứng viên...</p>
              </div>
            ) : pendingApps.length === 0 ? (
              <div className="emptyState" style={{ padding: '24px 10px', height: '100%', justifyContent: 'center' }}>
                <span style={{ fontSize: 30, color: 'var(--brand)' }}>✓</span>
                <b style={{ fontSize: 13.5 }}>Tuyệt vời! Bạn không còn ứng viên nào đang chờ duyệt.</b>
                <p style={{ fontSize: 12, maxWidth: 360, margin: 0 }}>Khi có người lao động nộp đơn ứng tuyển, họ sẽ xuất hiện tại đây để bạn xem xét ngay.</p>
              </div>
            ) : (
              pendingApps.map((a) => (
                <div className="candidate" key={a.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
                  <div className="profileAvatar smallAvatar" style={{ width: 36, height: 36, fontSize: 15, flexShrink: 0 }}>
                    {(a.full_name || 'N').charAt(0)}
                  </div>
                  <div className="candidateInfo" style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 13.5, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {a.full_name}
                    </b>
                    <span style={{ fontSize: 12, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      Ứng tuyển: <b>{a.title}</b>
                    </span>
                    <small style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                      {a.worker_rating || 5.0} ★ · SĐT: {a.phone || 'Chưa cập nhật'}
                    </small>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                    {a.worker_is_working ? (
                      <span
                        style={{
                          fontSize: 11,
                          color: '#c2410c',
                          background: '#fff7ed',
                          border: '1px solid #fed7aa',
                          padding: '4px 8px',
                          borderRadius: 6,
                          fontWeight: 700
                        }}
                        title={a.worker_working_job_info ? `Đang trong ca làm việc: ${a.worker_working_job_info}` : 'Ứng viên đang trong ca làm việc tại cơ sở khác'}
                      >
                        💼 Đang làm việc
                      </span>
                    ) : (a.job_accepted_count >= a.slots || a.job_status === 'filled') ? (
                      <span
                        style={{
                          fontSize: 11,
                          color: '#94a3b8',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          padding: '4px 8px',
                          borderRadius: 6,
                          fontWeight: 600
                        }}
                      >
                        🔒 Đã đủ người
                      </span>
                    ) : (
                      <>
                        <button
                          className="miniBtn"
                          style={{ background: '#ecfdf5', color: '#047857', padding: '6px 10px', fontSize: 12, fontWeight: 700 }}
                          onClick={() => act(a.id, 'accepted')}
                        >
                          Nhận
                        </button>
                        <button
                          className="miniBtn dangerBtn"
                          style={{ padding: '6px 10px', fontSize: 12, fontWeight: 700 }}
                          onClick={() => act(a.id, 'rejected')}
                        >
                          Từ chối
                        </button>
                        <button
                          className="iconBtn"
                          title="Xem chi tiết hồ sơ ứng viên"
                          onClick={() => setCandidate(a)}
                          style={{ width: 32, height: 32 }}
                        >
                          <Icon name="arrow" size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Cột phải: Tin tuyển dụng đang tuyển */}
        <aside
          className="panel"
          style={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            padding: '16px 18px',
            borderRadius: 14,
            overflow: 'hidden',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}
        >
          <div className="panelHead" style={{ marginBottom: 10, flexShrink: 0 }}>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>Tin tuyển dụng đang mở</h2>
              <p style={{ fontSize: 11.5, color: 'var(--muted)', margin: '2px 0 0' }}>Các việc đang nhận người</p>
            </div>
            <Link to="/employer/jobs" className="textBtn" style={{ textDecoration: 'none', fontSize: 12 }}>
              Quản lý <Icon name="arrow" size={14} />
            </Link>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', paddingRight: 6 }}>
            {busy ? (
              <div className="emptyState" style={{ padding: '24px 0' }}>Đang tải...</div>
            ) : openJobs.length === 0 ? (
              <div className="emptyState" style={{ padding: '24px 10px', height: '100%', justifyContent: 'center' }}>
                <b style={{ fontSize: 13.5 }}>Chưa có tin tuyển dụng nào đang mở.</b>
                <button
                  className="primaryBtn"
                  onClick={onOpenPost}
                  style={{ marginTop: 8, fontSize: 12.5, padding: '7px 12px', background: 'var(--orange)' }}
                >
                  Đăng tin mới ngay
                </button>
              </div>
            ) : (
              openJobs.map((j) => (
                <div
                  key={j.id}
                  style={{
                    padding: '10px 0',
                    borderBottom: '1px solid var(--line)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 13, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{j.title}</b>
                    <span style={{ fontSize: 11.5, color: 'var(--muted)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {j.location} · <span style={{ color: 'var(--brand)', fontWeight: 600 }}>{formatMoney(j.pay)}/ca</span>
                    </span>
                  </div>
                  <Link
                    to={`/employer/candidates?jobId=${j.id}`}
                    className="miniBtn"
                    style={{ textDecoration: 'none', flexShrink: 0, fontSize: 11.5, padding: '6px 9px' }}
                  >
                    Xem đơn ({applications.filter((a) => a.job_id === j.id).length})
                  </Link>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>

      {candidate && (
        <CandidateModal
          candidate={candidate}
          close={() => setCandidate(null)}
          accept={() => {
            act(candidate.id, 'accepted');
            setCandidate(null);
          }}
          reject={() => {
            act(candidate.id, 'rejected');
            setCandidate(null);
          }}
        />
      )}
    </div>
  );
}
