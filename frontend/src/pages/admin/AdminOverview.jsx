import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import Stat from '../../components/ui/Stat';

export default function AdminOverview() {
  const { notify } = useAuth();
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api('/admin/overview');
      setData(res);
    } catch (e) {
      notify?.(e.message || 'Lỗi khi tải dữ liệu quản trị.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const verifications = data?.verifications || [];
  const reports = data?.reports || [];
  const jobs = data?.jobs || [];
  const applications = data?.applications || [];
  const users = data?.users || [];
  const stats = data?.stats || {};

  const pendingVerificationCount = typeof stats.pending_verifications === 'number' 
    ? stats.pending_verifications 
    : verifications.filter((v) => (v.verification_status || v.status) === 'pending').length;
  const pendingReportsCount = typeof stats.active_reports === 'number'
    ? stats.active_reports
    : reports.filter((r) => r.status === 'pending' || r.status === 'open' || r.status === 'reviewing').length;
  const openJobsCount = typeof stats.open_jobs === 'number' ? stats.open_jobs : jobs.filter((j) => j.status === 'open').length;
  const pendingAppsCount = applications.filter((a) => a.status === 'pending').length;

  return (
    <div>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small">TRUNG TÂM KIỂM SOÁT</div>
          <h1>Tổng quan Quản trị hệ thống</h1>
          <p>Ưu tiên xử lý các việc cần hành động gấp trước để giữ hệ thống an toàn và thông suốt.</p>
        </div>
      </div>

      {busy ? (
        <div className="emptyState" style={{ marginTop: 40 }}>
          <div className="loadingBar" />
          <p>Đang tải dữ liệu tổng quan quản trị...</p>
        </div>
      ) : (
        <>
          {/* 4 con số cần hành động */}
          <div style={{ marginTop: 20 }}>
            <h3 style={{ fontSize: 15, color: '#334155', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              ⚡ Cần xử lý ngay
            </h3>
            <div className="statGrid">
              <div
                className="stat"
                style={{
                  borderLeft: '4px solid #f59e0b',
                  background: pendingVerificationCount > 0 ? '#fffbeb' : '#fff'
                }}
              >
                <span>Duyệt CCCD chờ xử lý</span>
                <b style={{ color: pendingVerificationCount > 0 ? '#b45309' : '#0f766e' }}>
                  {pendingVerificationCount}
                </b>
                <Link to="/admin/verification" className="textBtn" style={{ textDecoration: 'none', marginTop: 4 }}>
                  Xử lý hàng đợi →
                </Link>
              </div>

              <div
                className="stat"
                style={{
                  borderLeft: '4px solid #ef4444',
                  background: pendingReportsCount > 0 ? '#fef2f2' : '#fff'
                }}
              >
                <span>Báo cáo / Khiếu nại mở</span>
                <b style={{ color: pendingReportsCount > 0 ? '#b91c1c' : '#0f766e' }}>
                  {pendingReportsCount}
                </b>
                <Link to="/admin/reports" className="textBtn" style={{ textDecoration: 'none', marginTop: 4 }}>
                  Xem khiếu nại →
                </Link>
              </div>

              <div className="stat" style={{ borderLeft: '4px solid #0f766e' }}>
                <span>Tin tuyển dụng đang mở</span>
                <b>{openJobsCount}</b>
                <Link to="/admin/jobs" className="textBtn" style={{ textDecoration: 'none', marginTop: 4 }}>
                  Kiểm duyệt tin →
                </Link>
              </div>

              <div className="stat" style={{ borderLeft: '4px solid #3b82f6' }}>
                <span>Đơn ứng tuyển đang chờ</span>
                <b>{pendingAppsCount}</b>
                <Link to="/admin/applications" className="textBtn" style={{ textDecoration: 'none', marginTop: 4 }}>
                  Xem đơn →
                </Link>
              </div>
            </div>
          </div>

          {/* Thống kê tổng thể hệ thống */}
          <div style={{ marginTop: 28 }}>
            <h3 style={{ fontSize: 15, color: '#334155', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              📊 Thống kê toàn sàn
            </h3>
            <div className="statGrid">
              <Stat
                label="Tổng thành viên"
                value={users.length}
                note={`${users.filter((u) => u.role === 'worker').length} người lao động · ${users.filter((u) => u.role === 'employer').length} nhà tuyển dụng`}
              />
              <Stat
                label="Tổng tin tuyển dụng"
                value={jobs.length}
                note={`${jobs.filter((j) => j.status === 'completed').length} ca đã hoàn thành`}
              />
              <Stat
                label="Tổng lượt ứng tuyển"
                value={applications.length}
                note={`${applications.filter((a) => a.status === 'accepted' || a.status === 'completed').length} lượt đã nhận làm`}
              />
              <Stat
                label="Đánh giá tích lũy"
                value={data?.reviews?.length || 0}
                note="nhận xét hai chiều"
              />
            </div>
          </div>

          {/* Quick queues: CCCD chờ duyệt và Báo cáo gần nhất */}
          <div className="dashboardGrid" style={{ marginTop: 28 }}>
            <section className="panel">
              <div className="panelHead">
                <div>
                  <h2>Hàng đợi duyệt CCCD ({pendingVerificationCount})</h2>
                  <p>Hồ sơ người lao động gửi yêu cầu định danh</p>
                </div>
                <Link to="/admin/verification" className="textBtn" style={{ textDecoration: 'none' }}>
                  Xem tất cả →
                </Link>
              </div>

              {pendingVerificationCount === 0 ? (
                <div className="emptyState" style={{ padding: '24px 0' }}>
                  <span style={{ fontSize: 24 }}>✓</span>
                  <b>Không có hồ sơ nào đang chờ duyệt.</b>
                </div>
              ) : (
                verifications
                  .filter((v) => v.status === 'pending')
                  .slice(0, 4)
                  .map((v) => (
                    <div key={v.id} className="adminRow" style={{ alignItems: 'center' }}>
                      <div className="profileAvatar smallAvatar">{(v.full_name || 'N').charAt(0)}</div>
                      <div className="adminRowMain">
                        <b>{v.full_name}</b>
                        <span>SĐT: {v.phone || 'Chưa cập nhật'} · {v.email}</span>
                      </div>
                      <Link to="/admin/verification" className="miniBtn" style={{ textDecoration: 'none' }}>
                        Duyệt ngay
                      </Link>
                    </div>
                  ))
              )}
            </section>

            <aside className="panel">
              <div className="panelHead">
                <div>
                  <h2>Khiếu nại chưa xử lý ({pendingReportsCount})</h2>
                  <p>Phản ánh gian lận hoặc bùng ca</p>
                </div>
                <Link to="/admin/reports" className="textBtn" style={{ textDecoration: 'none' }}>
                  Xem tất cả →
                </Link>
              </div>

              {pendingReportsCount === 0 ? (
                <div className="emptyState" style={{ padding: '24px 0' }}>
                  <span style={{ fontSize: 24 }}>✓</span>
                  <b>Không có khiếu nại nào đang mở.</b>
                </div>
              ) : (
                reports
                  .filter((r) => r.status === 'pending' || r.status === 'open')
                  .slice(0, 4)
                  .map((r) => (
                    <div key={r.id} className="adminRow" style={{ alignItems: 'center' }}>
                      <div className="adminRowMain">
                        <b style={{ color: '#b91c1c' }}>{r.reason}</b>
                        <span>Từ: {r.reporter_name} → Bị báo cáo: {r.reported_name}</span>
                      </div>
                      <Link to="/admin/reports" className="miniBtn dangerBtn" style={{ textDecoration: 'none' }}>
                        Xử lý
                      </Link>
                    </div>
                  ))
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
