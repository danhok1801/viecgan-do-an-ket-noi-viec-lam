import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/Icon';
import { api } from '../services/api';

/**
 * Trang đăng nhập Admin — route /admin/login
 * - Chỉ có form đăng nhập (không có đăng ký)
 * - Không được link từ Navbar công khai
 * - Nếu đăng nhập role không phải admin → báo lỗi
 */
export default function AdminLoginPage() {
  const { handleLoginSuccess, notify } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@viecgan.local');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  React.useEffect(() => {
    try {
      localStorage.removeItem('viecgan_guest_contact');
    } catch {
      // Bỏ qua
    }
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      localStorage.setItem('viecgan_token', data.token);
      const current = await api('/me');

      if (current.user?.role !== 'admin') {
        localStorage.removeItem('viecgan_token');
        setError('Tài khoản này không có quyền Quản trị viên.');
        return;
      }

      handleLoginSuccess(current.user, data.token);
      navigate('/admin', { replace: true });
    } catch (e) {
      setError(e.message || 'Đăng nhập thất bại.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#0f172a' }}>
      <div className="modal authModal" style={{ maxWidth: 400, width: '100%', margin: '0 16px' }}>
        <div className="authBrand">
          <span className="brandMark"><Icon name="brief" size={19} /></span>
          <b>Việc<span className="brandAccent">Gần</span></b>
        </div>

        <h2 style={{ marginTop: 16 }}>🛡️ Cổng Quản trị viên</h2>
        <p className="authDesc">Chỉ dành cho tài khoản Admin được cấp phép.</p>

        <form onSubmit={submit}>
          <label>Địa chỉ Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />

          <label style={{ marginTop: 10, display: 'block' }}>Mật khẩu</label>
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />

          {error && <div className="formError" style={{ margin: '10px 0' }}>{error}</div>}

          <button className="primaryBtn large full" disabled={busy} type="submit" style={{ marginTop: 14 }}>
            {busy ? 'Đang xác thực...' : 'Đăng nhập Admin'}
          </button>
        </form>

        <div style={{ marginTop: 12, fontSize: 12, color: 'var(--muted)', textAlign: 'center' }}>
          Trang này không dành cho người dùng thông thường.
        </div>
      </div>
    </div>
  );
}
