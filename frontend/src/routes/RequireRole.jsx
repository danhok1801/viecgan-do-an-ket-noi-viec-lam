import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Trang đích mặc định theo vai trò
const HOME_MAP = {
  worker: '/worker',
  employer: '/employer',
  admin: '/admin'
};

/**
 * Bảo vệ route theo vai trò.
 * - Chưa đăng nhập → về /login (hoặc /admin/login nếu là admin route)
 * - Đã đăng nhập nhưng sai role → về đúng trang của role đó
 * - Đang load lần đầu → hiển thị loading
 */
export function RequireRole({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div className="emptyState">Đang xác thực phiên đăng nhập...</div>
      </div>
    );
  }

  if (!user) {
    const loginPath = role === 'admin' ? '/admin/login' : '/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (user.role !== role) {
    const target = HOME_MAP[user.role] || '/';
    return <Navigate to={target} replace />;
  }

  return children;
}

/**
 * Chỉ cho phép người chưa đăng nhập truy cập.
 * Nếu đã đăng nhập → redirect về trang dashboard tương ứng.
 */
export function GuestOnly({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div className="emptyState">Đang tải...</div>
      </div>
    );
  }

  if (user) {
    const target = HOME_MAP[user.role] || '/';
    return <Navigate to={target} replace />;
  }

  return children;
}

export default RequireRole;
