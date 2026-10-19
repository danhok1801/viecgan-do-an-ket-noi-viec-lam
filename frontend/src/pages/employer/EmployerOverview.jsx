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
    <div className="container page" style={{ paddingTop: 20 }}>
      {/* THÔNG BÁO TRẠNG THÁI DUYỆT HỒ SƠ */}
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

      <div className="dashboardHead">
        <div>
          <div className="eyebrow small">BẢNG ĐIỀU KHIỂN NHÀ TUYỂN DỤNG</div>
          <h1>Tổng quan hôm nay</h1>
          <p>Xem các việc cần xử lý gấp: ứng viên chờ duyệt, ca làm sắp đến và tin đang tuyển.</p>
        </div>
        <div className="rowActions">
          <Link to="/employer/jobs" className="outlineBtn" style={{ textDecoration: 'none' }}>
            Quản lý tin đăng
          </Link>
          <button
            className={`primaryBtn ${isPendingApproval ? 'disabledBtn' : ''}`}
            onClick={handleOpenPost}
            title={isPendingApproval ? 'Tài khoản cần được Admin duyệt trước khi đăng việc' : 'Đăng việc mới'}
            style={isPendingApproval ? { opacity: 0.7, cursor: 'not-allowed' } : {}}
          >
            <Icon name="plus" size={17} /> Đăng việc mới
          </button>
        </div>
      </div>

      {/* Thống kê 4 con số */}
      <div className="statGrid">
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

      <div className="dashboardGrid" style={{ marginTop: 24 }}>
        {/* Cột trái: Ứng viên cần duyệt gấp */}
        <section className="panel">
          <div className="panelHead">
            <div>
              <h2>Ứng viên chờ duyệt ({pendingApps.length})</h2>
              <p>Phản hồi nhanh giúp ứng viên chủ động nhận việc và không hủy đơn.</p>
            </div>
            <Link to="/employer/candidates" className="textBtn" style={{ textDecoration: 'none' }}>
              Xem tất cả <Icon name="arrow" size={15} />
            </Link>
          </div>

          {busy ? (
            <div className="emptyState">
              <div className="loadingBar" />
              <p>Đang tải ứng viên...</p>
            </div>
          ) : pendingApps.length === 0 ? (
            <div className="emptyState" style={{ padding: '30px 10px' }}>
              <span style={{ fontSize: 32 }}>✓</span>
              <b>Tuyệt vời! Bạn không còn ứng viên nào đang chờ duyệt.</b>
              <p>Khi có người lao động nộp đơn ứng tuyển, họ sẽ xuất hiện tại đây.</p>
            </div>
          ) : (
            pendingApps.slice(0, 5).map((a) => (
              <div className="candidate" key={a.id} style={{ padding: '12px 0' }}>
                <div className="profileAvatar smallAvatar">
                  {(a.full_name || 'N').charAt(0)}
                </div>
                <div className="candidateInfo">
                  <b style={{ fontSize: 14 }}>{a.full_name}</b>
                  <span style={{ fontSize: 13 }}>
                    Ứng tuyển: <b>{a.title}</b>
                  </span>
                  <small style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {a.worker_rating || 5.0} ★ · SĐT: {a.phone || 'Chưa cập nhật'}
                  </small>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="miniBtn"
                    style={{ background: '#ecfdf5', color: '#047857' }}
                    onClick={() => act(a.id, 'accepted')}
                  >
                    Nhận
                  </button>
                  <button
                    className="miniBtn dangerBtn"
                    onClick={() => act(a.id, 'rejected')}
                  >
                    Từ chối
                  </button>
                  <button
                    className="iconBtn"
                    title="Chi tiết"
                    onClick={() => setCandidate(a)}
                  >
                    <Icon name="arrow" size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Cột phải: Tin tuyển dụng đang tuyển */}
        <aside className="panel">
          <div className="panelHead">
            <div>
              <h2>Tin tuyển dụng đang mở</h2>
              <p>Các tin đang tìm người làm</p>
            </div>
            <Link to="/employer/jobs" className="textBtn" style={{ textDecoration: 'none' }}>
              Quản lý <Icon name="arrow" size={15} />
            </Link>
          </div>

          {busy ? (
            <div className="emptyState">Đang tải...</div>
          ) : openJobs.length === 0 ? (
            <div className="emptyState" style={{ padding: '24px 8px' }}>
              <b>Chưa có tin tuyển dụng nào đang mở.</b>
              <button
                className="primaryBtn"
                onClick={onOpenPost}
                style={{ marginTop: 10, fontSize: 13 }}
              >
                Đăng tin mới ngay
              </button>
            </div>
          ) : (
            openJobs.slice(0, 4).map((j) => (
              <div
                key={j.id}
                style={{
                  padding: '12px 0',
                  borderTop: '1px solid var(--line)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <b style={{ fontSize: 14, display: 'block' }}>{j.title}</b>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {j.location} · {formatMoney(j.pay)}/ca
                  </span>
                </div>
                <Link
                  to={`/employer/candidates?jobId=${j.id}`}
                  className="miniBtn"
                  style={{ textDecoration: 'none' }}
                >
                  Xem đơn ({applications.filter((a) => a.job_id === j.id).length})
                </Link>
              </div>
            ))
          )}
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
