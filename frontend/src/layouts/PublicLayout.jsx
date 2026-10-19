import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/Icon';
import Footer from '../components/Footer';

/**
 * Layout công khai: Trang chủ, Tìm việc, Giới thiệu
 * - Có Navbar đầy đủ + Footer
 * - Chỉ hiển thị link phù hợp với người dùng công khai (không logged in)
 */
export default function PublicLayout({ children }) {
  const { user, unreadCount, notify, handleLogout, toast, setToast } = useAuth();
  const [mobileMenu, setMobileMenu] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path) => location.pathname === path;

  const onLogout = () => {
    handleLogout();
    navigate('/');
  };

  return (
    <div className="appLayout">
      {/* Toast toàn cục */}
      {toast && (
        <div className="toastBanner" onClick={() => setToast('')}>
          <span>{toast}</span>
        </div>
      )}

      <header className="topbar">
        <div className="container nav">
          <Link to="/" className="brand" style={{ textDecoration: 'none' }}>
            <span className="brandMark"><Icon name="brief" size={19} /></span>
            <span>Việc<span className="brandAccent">Gần</span></span>
          </Link>

          <nav className={mobileMenu ? 'navLinks open' : 'navLinks'}>
            <Link className={isActive('/') ? 'active' : ''} to="/" onClick={() => setMobileMenu(false)}>
              Trang chủ
            </Link>
            <Link className={isActive('/jobs') ? 'active' : ''} to="/jobs" onClick={() => setMobileMenu(false)}>
              Tìm việc
            </Link>
            <Link className={isActive('/about') ? 'active' : ''} to="/about" onClick={() => setMobileMenu(false)}>
              Giới thiệu
            </Link>
          </nav>

          <div className="navActions">
            {user && (
              <span className="rolePill">
                {user.role === 'worker' ? 'Người lao động'
                  : user.role === 'employer' ? 'Nhà tuyển dụng'
                  : 'Quản trị viên'}
              </span>
            )}

            {user ? (
              <>
                <button
                  className="outlineBtn"
                  onClick={() => navigate(user.role === 'worker' ? '/worker' : user.role === 'employer' ? '/employer' : '/admin')}
                >
                  Bảng điều khiển
                </button>
                <button className="outlineBtn" onClick={onLogout}>Đăng xuất</button>
              </>
            ) : (
              <>
                <Link to="/login" className="outlineBtn" style={{ textDecoration: 'none' }}>
                  Đăng nhập
                </Link>
                <Link to="/jobs" className="primaryBtn" style={{ textDecoration: 'none' }}>
                  Tìm việc
                </Link>
              </>
            )}

            <button className="mobileBtn" onClick={() => setMobileMenu(!mobileMenu)}>
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {children}
      </main>

      {/* Chỉ hiển thị Trung tâm hỗ trợ trực tiếp ở Trang chủ (Màn hình chính) */}
      {location.pathname === '/' && <Footer />}
    </div>
  );
}
