import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/Icon';
import { api } from '../services/api';

export default function AdminLayout({ children }) {
  const { user, handleLogout, toast, setToast } = useAuth();
  const navigate = useNavigate();
  const [badgeCounts, setBadgeCounts] = useState({ verification: 0, reports: 0, support: 0, appeals: 0 });

  useEffect(() => {
    let mounted = true;
    const loadBadges = () => {
      Promise.all([
        api('/admin/overview').catch(() => ({})),
        api('/support/unread').catch(() => ({ unreadCount: 0 }))
      ]).then(([res, unread]) => {
        const vCount = typeof res.stats?.pending_verifications === 'number'
          ? res.stats.pending_verifications
          : (res.verifications || []).filter((v) => (v.verification_status || v.status) === 'pending').length;
        const rCount = typeof res.stats?.active_reports === 'number'
          ? res.stats.active_reports
          : (res.reports || []).filter((r) => r.status === 'pending' || r.status === 'open' || r.status === 'reviewing').length;
        const aCount = typeof res.stats?.active_appeals === 'number'
          ? res.stats.active_appeals
          : (res.reputationAppeals || []).filter((a) => a.status === 'open').length;
        setBadgeCounts({ verification: vCount, reports: rCount, support: unread.unreadCount || 0, appeals: aCount });
      });
    };

    loadBadges();
    const interval = setInterval(loadBadges, 8000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const onLogout = () => {
    localStorage.removeItem('viecgan_token');
    sessionStorage.setItem('viecgan_logout_notice', 'Đã đăng xuất an toàn khỏi tài khoản Quản trị viên.');
    window.location.replace('/');
  };

  const navItems = [
    { label: 'Tổng quan', path: '/admin', end: true, icon: 'brief' },
    { label: 'Hỗ trợ & Trò chuyện', path: '/admin/support', badge: badgeCounts.support, icon: 'bell' },
    { label: 'Duyệt CCCD', path: '/admin/verification', badge: badgeCounts.verification, icon: 'shield' },
    { label: 'Báo cáo & Khiếu nại', path: '/admin/reports', badge: badgeCounts.reports, icon: 'bell' },
    { label: 'Điểm uy tín & Kháng nghị', path: '/admin/reputation', badge: badgeCounts.appeals, icon: 'star' },
    { label: 'Tin tuyển dụng', path: '/admin/jobs', icon: 'brief' },
    { label: 'Người dùng', path: '/admin/users', icon: 'check' },
    { label: 'Đơn ứng tuyển', path: '/admin/applications', icon: 'clock' },
    { label: 'Đánh giá 2 chiều', path: '/admin/reviews', icon: 'star' },
    { label: 'Danh mục hệ thống', path: '/admin/master-data', icon: 'map' },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)' }}>
      {toast && (
        <div className="toastBanner" onClick={() => setToast('')}>
          <span>{toast}</span>
        </div>
      )}

      {/* Sidebar cố định bên trái */}
      <aside className="adminSidebar">
        <div className="adminSidebarBrand">
          <Link to="/admin" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fff', textDecoration: 'none' }}>
            <span className="brandMark" style={{ width: 32, height: 32 }}><Icon name="brief" size={16} /></span>
            <span>Việc<span className="brandAccent">Gần</span></span>
          </Link>
          <small style={{ display: 'block', fontSize: 11, color: '#64748b', marginTop: 4 }}>
            Cổng Quản trị viên
          </small>
        </div>

        <nav className="adminNav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) => `adminNavItem ${isActive ? 'active' : ''}`}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <span>{item.label}</span>
              {Boolean(item.badge) && item.badge > 0 && (
                <span
                  style={{
                    background: '#ef4444',
                    color: '#fff',
                    borderRadius: 10,
                    padding: '2px 7px',
                    fontSize: 11,
                    fontWeight: 700
                  }}
                >
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="adminSidebarFooter">
          <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>
            🛡️ {user?.full_name || 'Quản trị viên'}
          </div>
          <button
            className="outlineBtn full"
            onClick={onLogout}
            style={{ fontSize: 12, padding: '7px 12px', background: '#1e293b', color: '#cbd5e1', borderColor: '#334155' }}
          >
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Vùng nội dung chính */}
      <main className="adminContent">
        {children}
      </main>
    </div>
  );
}
