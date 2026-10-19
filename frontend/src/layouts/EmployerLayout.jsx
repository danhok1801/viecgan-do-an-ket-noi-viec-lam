import React, { useState } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/Icon';
import { PostModal, NotificationsModal } from '../components/FormModals';
import SupportChatWidget from '../components/SupportChatWidget';
import Footer from '../components/Footer';

export default function EmployerLayout({ children }) {
  const { user, notify, handleLogout, toast, setToast, categories, locations, unreadCount, loadMe, switchRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPost, setShowPost] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const onLogout = () => {
    handleLogout();
    navigate('/');
  };

  const handleSwitchToWorker = async () => {
    const res = await switchRole();
    if (res.success) {
      navigate('/worker');
    } else if (res.canRegister) {
      if (window.confirm('Bạn chưa có tài khoản Người lao động. Bạn có muốn đăng ký ngay với cùng Email và SĐT này không? (Thông tin và hồ sơ sẽ tách biệt hoàn toàn)')) {
        navigate('/login?mode=register&role=worker');
      }
    }
  };

  // Truyền hàm mở PostModal và refreshKey vào children
  const childrenWithProps = React.isValidElement(children)
    ? React.cloneElement(children, {
        onOpenPost: () => setShowPost(true),
        refreshKey
      })
    : children;

  return (
    <div className="appLayout">
      {toast && (
        <div className="toastBanner" onClick={() => setToast('')}>
          <span>{toast}</span>
        </div>
      )}

      {/* Topbar Nhà tuyển dụng */}
      <header className="topbar">
        <div className="container nav employerNavContainer">
          <Link to="/employer" className="brand" style={{ textDecoration: 'none', flexShrink: 0 }}>
            <span className="brandMark"><Icon name="brief" size={19} /></span>
            <span>Việc<span className="brandAccent">Gần</span></span>
          </Link>

          {/* Menu mục lục Nhà tuyển dụng đẹp, vừa vặn */}
          <nav className="employerNavLinks" aria-label="Mục lục nhà tuyển dụng">
            <NavLink
              to="/employer"
              end
              className={({ isActive }) => `employerNavItem ${isActive ? 'active' : ''}`}
            >
              <span className="navIcon">📊</span>
              <span>Tổng quan</span>
            </NavLink>
            <NavLink
              to="/employer/jobs"
              className={({ isActive }) => `employerNavItem ${isActive ? 'active' : ''}`}
            >
              <span className="navIcon">📋</span>
              <span>Tin tuyển dụng</span>
            </NavLink>
            <NavLink
              to="/employer/candidates"
              className={({ isActive }) => `employerNavItem ${isActive ? 'active' : ''}`}
            >
              <span className="navIcon">👥</span>
              <span>Ứng viên</span>
            </NavLink>
            <NavLink
              to="/employer/profile"
              className={({ isActive }) => `employerNavItem ${isActive ? 'active' : ''}`}
            >
              <span className="navIcon">🏢</span>
              <span>Hồ sơ cơ sở</span>
            </NavLink>
            <NavLink
              to="/employer/reports"
              className={({ isActive }) => `employerNavItem ${isActive ? 'active' : ''}`}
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

            {/* Nút Đăng việc mới luôn nổi bật */}
            <button
              className="primaryBtn"
              onClick={() => setShowPost(true)}
              style={{
                fontSize: 12.5,
                padding: '8px 13px',
                background: 'var(--orange)',
                boxShadow: '0 3px 10px rgba(234, 138, 43, 0.25)',
                whiteSpace: 'nowrap'
              }}
            >
              <Icon name="plus" size={15} /> Đăng tin mới
            </button>

            <Link
              to="/employer/profile"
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
              title="Xem hồ sơ nhà tuyển dụng"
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
                <span className="rolePill" style={{ padding: '4px 8px', fontSize: 11 }}>NTD</span>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15, maxWidth: 115 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user?.full_name || 'Nhà tuyển dụng'}
                </span>
                <span style={{ fontSize: 10.5, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user?.business_name || user?.company_name || 'Hồ sơ cơ sở'}
                </span>
              </div>
            </Link>

            {/* Badge Nhà tuyển dụng với icon cạnh Đăng xuất */}
            <span
              style={{
                fontSize: 11.5,
                padding: '5px 9px',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                background: '#eff6ff',
                color: '#1d4ed8',
                border: '1px solid #bfdbfe',
                fontWeight: 700,
                borderRadius: 8,
                whiteSpace: 'nowrap'
              }}
              title="Vai trò hiện tại: Nhà tuyển dụng"
            >
              <span>🏢</span>
              <span>Nhà tuyển dụng</span>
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

      {/* Nội dung chính */}
      <main style={{ flex: 1 }}>
        {childrenWithProps}
      </main>

      {/* Chỉ hiển thị Trung tâm hỗ trợ trực tiếp ở màn hình Khiếu nại */}
      {location.pathname === '/employer/reports' && <Footer />}

      {/* Post Modal */}
      {showPost && (
        <PostModal
          close={() => setShowPost(false)}
          notify={notify}
          categories={categories}
          locations={locations}
          onCreated={() => {
            setRefreshKey((k) => k + 1);
            notify('Đã đăng tin tuyển dụng mới thành công!');
            setShowPost(false);
          }}
        />
      )}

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
