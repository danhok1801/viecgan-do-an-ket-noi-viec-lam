import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true khi đang fetch /me lần đầu
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState('');
  const [categories, setCategories] = useState([
    { id: 1, name: 'Nhà hàng' },
    { id: 2, name: 'F&B' },
    { id: 3, name: 'Kho vận' },
    { id: 4, name: 'Sự kiện' },
    { id: 5, name: 'Dịch vụ' }
  ]);
  const [locations, setLocations] = useState([
    { id: 1, name: 'Ba Đình' },
    { id: 2, name: 'Bắc Từ Liêm' },
    { id: 3, name: 'Cầu Giấy' },
    { id: 4, name: 'Đống Đa' },
    { id: 5, name: 'Hà Đông' },
    { id: 6, name: 'Hai Bà Trưng' },
    { id: 7, name: 'Hoàn Kiếm' },
    { id: 8, name: 'Hoàng Mai' },
    { id: 9, name: 'Long Biên' },
    { id: 10, name: 'Nam Từ Liêm' },
    { id: 11, name: 'Tây Hồ' },
    { id: 12, name: 'Thanh Xuân' }
  ]);

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? '' : cur));
    }, 3800);
  }, []);

  const loadMasterData = useCallback(async () => {
    try {
      const [catRes, locRes] = await Promise.all([
        api('/categories'),
        api('/locations')
      ]);
      if (Array.isArray(catRes) && catRes.length > 0) setCategories(catRes);
      if (Array.isArray(locRes) && locRes.length > 0) setLocations(locRes);
    } catch {
      // Giữ dữ liệu mặc định nếu lỗi mạng
    }
  }, []);

  const loadMe = useCallback(async () => {
    const token = localStorage.getItem('viecgan_token');
    if (!token) {
      setUser(null);
      setUnreadCount(0);
      setLoading(false);
      return;
    }
    try {
      const res = await api('/me');
      setUser(res.user);
      try {
        const notifRes = await api('/me/notifications');
        const count = (notifRes.notifications || []).filter((n) => !n.is_read).length;
        setUnreadCount(count);
      } catch {
        // lỗi thông báo không ảnh hưởng đến đăng nhập
      }
    } catch {
      localStorage.removeItem('viecgan_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Gọi khi đăng nhập thành công — trả về user để route guard dùng ngay
  const handleLoginSuccess = useCallback((userData, token) => {
    if (token) localStorage.setItem('viecgan_token', token);
    setUser(userData);
    notify(`Chào mừng trở lại, ${userData.full_name}!`);
    return userData;
  }, [notify]);

  const handleLogout = useCallback((redirectPath = '/') => {
    localStorage.removeItem('viecgan_token');
    setUser(null);
    setUnreadCount(0);
    sessionStorage.setItem('viecgan_logout_notice', 'Đã đăng xuất an toàn khỏi tài khoản.');
    if (redirectPath) {
      window.location.replace(redirectPath);
    } else {
      notify('Đã đăng xuất an toàn khỏi tài khoản.');
    }
  }, [notify]);

  const switchRole = useCallback(async () => {
    try {
      const res = await api('/auth/switch-role', { method: 'POST' });
      if (res.token && res.user) {
        localStorage.setItem('viecgan_token', res.token);
        setUser(res.user);
        notify(res.message || 'Đã chuyển đổi vai trò thành công!');
        return { success: true, user: res.user };
      }
      return { success: false };
    } catch (err) {
      return { 
        success: false, 
        canRegister: err.canRegister || false, 
        message: err.message || 'Không thể chuyển đổi vai trò.' 
      };
    }
  }, [notify]);

  useEffect(() => {
    const notice = sessionStorage.getItem('viecgan_logout_notice');
    if (notice) {
      sessionStorage.removeItem('viecgan_logout_notice');
      notify(notice);
    }
    loadMe();
    loadMasterData();
  }, [loadMe, loadMasterData, notify]);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        unreadCount,
        setUnreadCount,
        toast,
        setToast,
        notify,
        categories,
        locations,
        loadMasterData,
        loadMe,
        handleLoginSuccess,
        handleLogout,
        switchRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải được dùng bên trong AuthProvider');
  return ctx;
}
