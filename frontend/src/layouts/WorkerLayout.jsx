import React, { useState } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/Icon';
import { NotificationsModal } from '../components/FormModals';
import SupportChatWidget from '../components/SupportChatWidget';
import Footer from '../components/Footer';

export default function WorkerLayout({ children }) {
  const { user, unreadCount, handleLogout, toast, setToast, loadMe, notify, switchRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showNotifications, setShowNotifications] = useState(false);

  const onLogout = () => {
    handleLogout();
    navigate('/');
  };

  const handleSwitchToEmployer = async () => {
    const res = await switchRole();
    if (res.success) {
      navigate('/employer');
    } else if (res.canRegister) {
      if (window.confirm('Bạn chưa có tài khoản Nhà tuyển dụng. Bạn có muốn đăng ký ngay với cùng Email và SĐT này không? (Thông tin cơ sở sẽ tách biệt hoàn toàn)')) {
        navigate('/login?mode=register&role=employer');
      }
    }
  };

  return (
    <div className="appLayout">
      {toast && (
        <div className="toastBanner" onClick={() => setToast('')}>
          <span>{toast}</span>
        </div>
      )}

      {/* Top navigation */}
      <header className="topbar">
        <div className="container nav workerNavContainer">
          <Link to="/worker" className="brand" style={{ textDecoration: 'none', flexShrink: 0 }}>
            <span className="brandMark"><Icon name="brief" size={19} /></span>
            <span>Việc<span className="brandAccent">Gần</span></span>
          </Link>

          {/* Menu mục lục Người lao động đẹp, vừa vặn với icon */}
          <nav className="workerNavLinks" aria-label="Mục lục người lao động">
            <NavLink
              to="/worker"
              end
              className={({ isActive }) => `workerNavItem ${isActive ? 'active' : ''}`}
            >
              <span className="navIcon">💼</span>
              <span>Việc làm</span>
            </NavLink>
            <NavLink
              to="/worker/applications"
              className={({ isActive }) => `workerNavItem ${isActive ? 'active' : ''}`}
            >
              <span className="navIcon">📋</span>
              <span>Đơn của tôi</span>
            </NavLink>
            <NavLink
              to="/worker/profile"
              className={({ isActive }) => `workerNavItem ${isActive ? 'active' : ''}`}
            >
              <span className="navIcon">🪪</span>
              <span>Hồ sơ & Định danh</span>
            </NavLink>
            <NavLink
              to="/worker/reports"
              className={({ isActive }) => `workerNavItem ${isActive ? 'active' : ''}`}
            >
              <span className="navIcon">⚖️</span>
              <span>Khiếu nại</span>
            </NavLink>
          </nav>

          <div className="navActions" style={{ gap: 8, alignItems: 'center', marginLeft: 'auto' }}>
            {/* Chuông thông báo */}
            <button
              className="iconBtn notifBtn"
              title="Thông báo"
              onClick={() => setShowNotifications(true)}
              style={{ width: 36, height: 36 }}
            >
              <Icon name="bell" size={17} />
              {unreadCount > 0 && (
                <span className="bellBadge">{unreadCount > 9 ? '9+' : unreadCount}</span>
              )}
            </button>

            {/* Xem hồ sơ người lao động */}
            <Link
              to="/worker/profile"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                textDecoration: 'none',
                color: 'inherit',
                padding: '4px 8px',
                borderRadius: 8,
                background: '#f8fafc',
                border: '1px solid #e2e8f0'
              }}
              title="Xem hồ sơ người lao động"
            >
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt="Avatar áo có cổ"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '2px solid #0f766e',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.08)'
                  }}
                />
              ) : (
                <span className="rolePill" style={{ padding: '4px 8px', fontSize: 11 }}>LĐ</span>
              )}
              {user?.full_name && (
                <span style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user.full_name}
                </span>
              )}
            </Link>

            {/* Badge vai trò Người lao động với icon */}
            <span
              style={{
                fontSize: 11.5,
                padding: '5px 9px',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                background: '#f0fdf4',
                color: '#15803d',
                border: '1px solid #bbf7d0',
                fontWeight: 700,
                borderRadius: 8,
                whiteSpace: 'nowrap'
              }}
              title="Vai trò hiện tại: Người lao động"
            >
              <span>👷‍♂️</span>
              <span>Người lao động</span>
            </span>

            <button
              className="outlineBtn"
              onClick={onLogout}
              style={{ fontSize: 12, padding: '6px 10px', borderRadius: 8, whiteSpace: 'nowrap' }}
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main style={{ flex: 1, paddingBottom: 60 }}>
        {children}
      </main>

      {/* Chỉ hiển thị Trung tâm hỗ trợ trực tiếp ở màn hình Khiếu nại */}
      {location.pathname === '/worker/reports' && <Footer />}

      {/* Mobile Bottom Tab Bar */}
      <nav className="mobileTabBar">
        <NavLink
          to="/worker"
          end
          className={({ isActive }) => `tabItem ${isActive ? 'active' : ''}`}
        >
          <Icon name="brief" size={20} />
          <span>Việc làm</span>
        </NavLink>
        <NavLink
          to="/worker/applications"
          className={({ isActive }) => `tabItem ${isActive ? 'active' : ''}`}
        >
          <Icon name="clock" size={20} />
          <span>Đơn của tôi</span>
        </NavLink>
        <NavLink
          to="/worker/profile"
          className={({ isActive }) => `tabItem ${isActive ? 'active' : ''}`}
        >
          <Icon name="shield" size={20} />
          <span>Hồ sơ</span>
        </NavLink>
        <NavLink
          to="/worker/reports"
          className={({ isActive }) => `tabItem ${isActive ? 'active' : ''}`}
        >
          <Icon name="alert" size={20} />
          <span>Khiếu nại</span>
        </NavLink>
      </nav>

      {/* Notifications Modal */}
      {showNotifications && (
        <NotificationsModal
          close={() => setShowNotifications(false)}
          notify={notify}
          onRefreshUnread={() => loadMe()}
        />
      )}

      {/* Floating Chat with Admin */}
      <SupportChatWidget />
    </div>
  );
}
