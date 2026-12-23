import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/Icon';
import { api } from '../services/api';

/**
 * Trang đăng nhập / đăng ký — route /login
 * Quy trình đăng ký 2 bước:
 * Bước 1: Chọn vai trò (Người tìm việc / Nhà tuyển dụng)
 * Bước 2: Điền thông tin phù hợp với vai trò đã chọn
 */
export default function LoginPage() {
  const { handleLoginSuccess, notify } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [registerStep, setRegisterStep] = useState(1); // 1: Chọn vai trò | 2: Điền thông tin

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState(20);
  const [registerRole, setRegisterRole] = useState('worker'); // 'worker' | 'employer'
  const [avatarUrl, setAvatarUrl] = useState('');
  const [businessPhoto, setBusinessPhoto] = useState('');
  const [idCardFront, setIdCardFront] = useState('');
  const [idCardBack, setIdCardBack] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loginRole, setLoginRole] = useState('worker'); // 'worker' | 'employer'
  const [roleSelectionAccounts, setRoleSelectionAccounts] = useState([]);

  // State chuyên dụng cho quy trình Quên mật khẩu OTP qua Gmail
  const [forgotStep, setForgotStep] = useState(1); // 1: Nhập email | 2: Nhập OTP | 3: Đặt lại MK | 4: Thành công
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [recoveredRole, setRecoveredRole] = useState('');
  const otpInputRefs = useRef([]);

  const avatarInputRef = useRef(null);
  const businessPhotoInputRef = useRef(null);
  const frontInputRef = useRef(null);
  const backInputRef = useRef(null);

  // Đọc query param khi chuyển hướng từ các trang khác (ví dụ: /login?mode=register&role=employer)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const qMode = params.get('mode');
    const qRole = params.get('role');
    const qEmail = params.get('email');
    const qPhone = params.get('phone');

    if (qEmail) setEmail(qEmail);
    if (qPhone) setPhone(qPhone);

    if (qMode === 'register') {
      setMode('register');
      setRegisterStep(qRole ? 2 : 1);
    }
    if (qRole === 'employer' || qRole === 'worker' || qRole === 'admin') {
      setLoginRole(qRole);
      if (qRole !== 'admin') {
        setRegisterRole(qRole);
      }
    }
  }, [location.search]);

  // Khi ở màn hình login, hộp thư hỗ trợ luôn được làm mới từ đầu
  useEffect(() => {
    try {
      localStorage.removeItem('viecgan_guest_contact');
    } catch {
      // Bỏ qua
    }
  }, []);

  // Đếm ngược 60s cho việc gửi lại mã OTP
  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  const maskEmail = (str) => {
    if (!str || !str.includes('@')) return str;
    const [name, domain] = str.split('@');
    if (name.length <= 2) return name[0] + '***@' + domain;
    return name.slice(0, 2) + '***' + name.slice(-1) + '@' + domain;
  };

  const handlePhoneChange = (e) => {
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);
  };

  const handleFileChange = (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chỉ tải lên tệp hình ảnh (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Dung lượng ảnh tối đa 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { setter(reader.result); setError(''); };
    reader.readAsDataURL(file);
  };

  const switchToRegister = (selectedInitialRole) => {
    setMode('register');
    setRegisterStep(1);
    if (selectedInitialRole) {
      setRegisterRole(selectedInitialRole);
    }
    setError('');
    setRoleSelectionAccounts([]);
  };

  const switchToLogin = (targetRole) => {
    setMode('login');
    setRegisterStep(1);
    setForgotStep(1);
    const chosenRole = targetRole || recoveredRole || loginRole;
    if (chosenRole) {
      setLoginRole(chosenRole);
    }
    if (forgotEmail) {
      setEmail(forgotEmail);
    }
    setOtpDigits(['', '', '', '', '', '']);
    setResetToken('');
    setNewPassword('');
    setConfirmNewPassword('');
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setCountdown(0);
    setError('');
    setRoleSelectionAccounts([]);
  };

  // --- CÁC HÀM XỬ LÝ QUÊN MẬT KHẨU OTP QUA GMAIL ---
  const handleRequestOtp = async (isResend = false) => {
    const targetEmail = (forgotEmail || email).trim().toLowerCase();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await api('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail })
      });
      setForgotEmail(targetEmail);
      setForgotStep(2);
      setCountdown(30);
      setOtpDigits(['', '', '', '', '', '']);
      notify(isResend ? 'Đã gửi lại mã OTP mới qua Gmail!' : 'Mã xác thực OTP đã được gửi về hộp thư Gmail của bạn!');
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    } catch (err) {
      setError(err.message || 'Không thể gửi mã xác thực. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const handleOtpChange = (index, value) => {
    const cleanVal = value.replace(/\D/g, '');
    if (!cleanVal) {
      const newDigits = [...otpDigits];
      newDigits[index] = '';
      setOtpDigits(newDigits);
      return;
    }

    // Nếu người dùng dán (paste) nhiều số
    if (cleanVal.length > 1) {
      const pasteNums = cleanVal.slice(0, 6).split('');
      const newDigits = [...otpDigits];
      pasteNums.forEach((char, i) => {
        if (i < 6) newDigits[i] = char;
      });
      setOtpDigits(newDigits);
      const nextFocus = Math.min(pasteNums.length, 5);
      otpInputRefs.current[nextFocus]?.focus();
      if (pasteNums.length === 6) {
        triggerVerifyOtp(newDigits.join(''));
      }
      return;
    }

    const newDigits = [...otpDigits];
    newDigits[index] = cleanVal[cleanVal.length - 1];
    setOtpDigits(newDigits);

    // Tự động nhảy ô tiếp theo
    if (index < 5 && cleanVal) {
      otpInputRefs.current[index + 1]?.focus();
    }

    // Kiểm tra nếu đủ 6 chữ số thì tự động kích hoạt xác thực
    const fullCode = newDigits.join('');
    if (fullCode.length === 6 && !newDigits.includes('')) {
      triggerVerifyOtp(fullCode);
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length > 0) {
      const newDigits = [...otpDigits];
      pasted.split('').forEach((char, i) => {
        if (i < 6) newDigits[i] = char;
      });
      setOtpDigits(newDigits);
      const nextFocus = Math.min(pasted.length, 5);
      otpInputRefs.current[nextFocus]?.focus();
      if (pasted.length === 6) {
        triggerVerifyOtp(newDigits.join(''));
      }
    }
  };

  const triggerVerifyOtp = async (codeToVerify) => {
    const finalOtp = codeToVerify || otpDigits.join('');
    if (finalOtp.length !== 6) {
      setError('Vui lòng nhập đầy đủ mã OTP 6 chữ số.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const res = await api('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail, otp: finalOtp })
      });
      setResetToken(res.resetToken);
      setForgotStep(3);
      notify('Xác thực mã OTP thành công! Vui lòng thiết lập mật khẩu mới.');
    } catch (err) {
      setError(err.message || 'Mã OTP không hợp lệ hoặc đã hết hạn.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const hasLetter = /[A-Za-z]/.test(newPassword);
    const hasDigit = /\d/.test(newPassword);

    if (!newPassword || newPassword.length < 8 || !hasLetter || !hasDigit) {
      setError('Mật khẩu mới phải có tối thiểu 8 ký tự, bao gồm cả chữ cái và chữ số.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Mật khẩu xác nhận không trùng khớp.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const res = await api('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: forgotEmail,
          resetToken,
          newPassword,
          confirmPassword: confirmNewPassword
        })
      });
      if (res.role) {
        setRecoveredRole(res.role);
      }
      setForgotStep(4);
      notify('Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay.');
    } catch (err) {
      setError(err.message || 'Không thể đặt lại mật khẩu. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectRoleLogin = async (chosenRole) => {
    setBusy(true);
    setError('');
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, role: chosenRole })
      });
      localStorage.setItem('viecgan_token', data.token);
      const current = await api('/me');
      const loggedUser = handleLoginSuccess(current.user, data.token);
      const roleHome = loggedUser.role === 'worker' ? '/worker'
        : loggedUser.role === 'employer' ? '/employer'
        : '/admin';
      navigate(roleHome, { replace: true });
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại.');
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    if (mode === 'forgot') {
      if (forgotStep === 1) {
        handleRequestOtp();
      } else if (forgotStep === 2) {
        triggerVerifyOtp();
      } else if (forgotStep === 3) {
        handleResetPassword(e);
      }
      return;
    }

    if (mode === 'register') {
      if (!fullName.trim()) {
        setError(registerRole === 'worker' ? 'Vui lòng nhập họ và tên của bạn.' : 'Vui lòng nhập họ tên người quản lý / liên hệ.');
        return;
      }
      if (registerRole === 'employer' && !businessName.trim()) {
        setError('Vui lòng nhập tên cơ sở kinh doanh, cửa hàng hoặc doanh nghiệp.');
        return;
      }
      if (!phone || phone.length !== 10 || !phone.startsWith('0')) {
        setError('Yêu cầu số điện thoại đủ 10 số, bắt đầu bằng số 0 (Ví dụ: 0912345678).');
        return;
      }
      const numAge = Number(age);
      if (!numAge || numAge < (registerRole === 'employer' ? 18 : 16) || numAge > 80) {
        setError(`Độ tuổi không hợp lệ (từ ${registerRole === 'employer' ? 18 : 16} đến 80 tuổi).`);
        return;
      }
      if (!address.trim()) {
        setError(registerRole === 'worker' ? 'Vui lòng nhập địa chỉ thường trú / nơi ở của bạn.' : 'Vui lòng nhập địa chỉ trụ sở / địa chỉ cơ sở kinh doanh của bạn.');
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('Vui lòng nhập địa chỉ email hợp lệ.');
        return;
      }
      if (!password || password.length < 6) {
        setError('Mật khẩu phải có tối thiểu 6 ký tự.');
        return;
      }
      if (registerRole === 'worker') {
        if (!avatarUrl) {
          setError('Người lao động bắt buộc phải tải lên ảnh chân dung áo có cổ để làm ảnh đại diện hồ sơ.');
          return;
        }
      }
      if (registerRole === 'employer') {
        if (!businessPhoto) {
          setError('Nhà tuyển dụng bắt buộc phải tải lên Hình ảnh quán / cơ sở kinh doanh để làm ảnh đại diện trên website.');
          return;
        }
        if (!avatarUrl) {
          setError('Nhà tuyển dụng bắt buộc phải tải lên ảnh chân dung áo có cổ để làm ảnh đại diện hồ sơ và đối chiếu CCCD.');
          return;
        }
        if (!idCardFront || !idCardBack) {
          setError('Nhà tuyển dụng bắt buộc phải tải lên ảnh Căn cước công dân (CCCD 2 mặt) để Admin phê duyệt.');
          return;
        }
      }
    }

    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        const loginPayload = { email, password };
        if (loginRole) loginPayload.role = loginRole;
        const data = await api('/auth/login', { method: 'POST', body: JSON.stringify(loginPayload) });

        if (data.requireRoleSelection) {
          setRoleSelectionAccounts(data.accounts || []);
          setBusy(false);
          return;
        }

        localStorage.setItem('viecgan_token', data.token);
        const current = await api('/me');

        if (loginRole === 'admin' && current.user?.role !== 'admin') {
          localStorage.removeItem('viecgan_token');
          setError('Tài khoản này không có quyền Quản trị viên (Admin).');
          setBusy(false);
          return;
        }

        const loggedUser = handleLoginSuccess(current.user, data.token);

        const from = location.state?.from?.pathname;
        const roleHome = loggedUser.role === 'worker' ? '/worker'
          : loggedUser.role === 'employer' ? '/employer'
          : '/admin';
        navigate(from || roleHome, { replace: true });
        return;
      }

      const data = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          businessName: registerRole === 'employer' ? businessName : fullName,
          email,
          password,
          phone,
          age: Number(age),
          address: address.trim(),
          role: registerRole,
          avatarUrl,
          businessPhoto: registerRole === 'employer' ? businessPhoto : '',
          idCardFront,
          idCardBack
        })
      });

      localStorage.setItem('viecgan_token', data.token);
      const current = await api('/me');
      const loggedUser = handleLoginSuccess(current.user, data.token);

      const from = location.state?.from?.pathname;
      const roleHome = loggedUser.role === 'worker' ? '/worker'
        : loggedUser.role === 'employer' ? '/employer'
        : '/admin';
      navigate(from || roleHome, { replace: true });
    } catch (e) {
      setError(e.message || 'Thao tác thất bại.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="page"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '75vh',
        padding: '24px 16px'
      }}
    >
      <div
        className="modal authModal"
        style={{
          maxWidth: mode === 'register' && registerStep === 1 ? 580 : 500,
          width: '100%',
          position: 'relative',
          margin: '20px auto',
          maxHeight: '92vh',
          overflowY: 'auto'
        }}
      >
        <div className="authBrand">
          <span className="brandMark"><Icon name="brief" size={19} /></span>
          <b>Việc<span className="brandAccent">Gần</span></b>
        </div>

        {/* ===================== CHẾ ĐỘ QUÊN MẬT KHẨU (OTP GMAIL 3 BƯỚC) ===================== */}
        {mode === 'forgot' ? (
          <div>
            {/* Thanh tiến trình 3 bước trực quan */}
            <div className="forgotStepsBar">
              <div className={`forgotStepItem ${forgotStep === 1 ? 'active' : forgotStep > 1 ? 'done' : ''}`}>
                <div className="forgotStepCircle">
                  {forgotStep > 1 ? '✓' : '1'}
                </div>
                <span className="forgotStepLabel">Nhập Email</span>
              </div>
              <div className={`forgotStepItem ${forgotStep === 2 ? 'active' : forgotStep > 2 ? 'done' : ''}`}>
                <div className="forgotStepCircle">
                  {forgotStep > 2 ? '✓' : '2'}
                </div>
                <span className="forgotStepLabel">Nhập OTP</span>
              </div>
              <div className={`forgotStepItem ${forgotStep === 3 ? 'active' : forgotStep > 3 ? 'done' : ''}`}>
                <div className="forgotStepCircle">
                  {forgotStep > 3 ? '✓' : '3'}
                </div>
                <span className="forgotStepLabel">Mật khẩu mới</span>
              </div>
            </div>

            {/* BƯỚC 1: NHẬP EMAIL */}
            {forgotStep === 1 && (
              <div>
                <h2 style={{ fontSize: 22, marginBottom: 6 }}>Quên mật khẩu?</h2>
                <p className="authDesc" style={{ marginBottom: 16 }}>
                  Nhập email đăng ký tài khoản của bạn. ViệcGần sẽ gửi mã OTP 6 số để xác thực danh tính.
                </p>

                <form onSubmit={submit}>
                  <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Địa chỉ Email Gmail / Tài khoản</label>
                  <input
                    value={forgotEmail || email}
                    onChange={(e) => {
                      setForgotEmail(e.target.value);
                      setEmail(e.target.value);
                      setError('');
                    }}
                    type="email"
                    placeholder="tenban@gmail.com"
                    autoFocus
                    required
                  />

                  {error && <div className="formError" style={{ margin: '12px 0 6px' }}>{error}</div>}

                  <button className="primaryBtn large full" disabled={busy} type="submit" style={{ marginTop: 14 }}>
                    {busy ? 'Đang gửi mã OTP...' : 'Gửi mã xác thực OTP qua Gmail'}
                  </button>

                  <button type="button" className="textBtn authSwitch" onClick={switchToLogin}>
                    ← Quay lại đăng nhập
                  </button>
                </form>
              </div>
            )}

            {/* BƯỚC 2: NHẬP MÃ OTP 6 CHỮ SỐ */}
            {forgotStep === 2 && (
              <div>
                <h2 style={{ fontSize: 22, marginBottom: 6 }}>Xác thực mã OTP</h2>
                <p className="authDesc" style={{ marginBottom: 10 }}>
                  Mã xác thực 6 số đã được gửi tới: <b>{maskEmail(forgotEmail)}</b>
                </p>

                <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <button
                    type="button"
                    onClick={() => { setForgotStep(1); setError(''); }}
                    style={{ background: 'none', border: 'none', color: '#0f766e', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
                  >
                    ✏️ Thay đổi email khác
                  </button>
                  <span style={{ fontSize: 12, color: '#64748b' }}>Hạn dùng: 5 phút</span>
                </div>

                {/* 6 ô nhập số OTP */}
                <div className="otpGrid">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => (otpInputRefs.current[idx] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      onPaste={handleOtpPaste}
                      className="otpInput"
                      autoFocus={idx === 0}
                    />
                  ))}
                </div>

                {/* Đếm ngược gửi lại mã */}
                <div style={{ margin: '14px 0 10px', textAlign: 'center', fontSize: 13, color: '#475569' }}>
                  {countdown > 0 ? (
                    <span>Bạn có thể yêu cầu gửi lại mã sau: <b style={{ color: '#0f766e' }}>{countdown}s</b></span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRequestOtp(true)}
                      disabled={busy}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#0f766e',
                        fontWeight: 700,
                        cursor: 'pointer',
                        fontSize: 13,
                        textDecoration: 'underline'
                      }}
                    >
                      🔄 Chưa nhận được mã? Gửi lại mã OTP
                    </button>
                  )}
                </div>

                {error && <div className="formError" style={{ margin: '10px 0' }}>{error}</div>}

                <button
                  className="primaryBtn large full"
                  disabled={busy || otpDigits.join('').length !== 6}
                  type="button"
                  onClick={() => triggerVerifyOtp()}
                  style={{ marginTop: 12 }}
                >
                  {busy ? 'Đang xác thực...' : 'Xác nhận mã OTP'}
                </button>

                <button type="button" className="textBtn authSwitch" onClick={switchToLogin}>
                  ← Quay lại đăng nhập
                </button>
              </div>
            )}

            {/* BƯỚC 3: THIẾT LẬP MẬT KHẨU MỚI */}
            {forgotStep === 3 && (
              <div>
                <h2 style={{ fontSize: 22, marginBottom: 6 }}>Thiết lập mật khẩu mới</h2>
                <p className="authDesc" style={{ marginBottom: 16 }}>
                  Vui lòng đặt mật khẩu mới tối thiểu 8 ký tự, bao gồm cả chữ cái và chữ số để bảo vệ tài khoản ViệcGần.
                </p>

                <form onSubmit={handleResetPassword}>
                  <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Mật khẩu mới</label>
                  <div className="passwordInputWrapper">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => { setNewPassword(e.target.value); setError(''); }}
                      placeholder="Tối thiểu 8 ký tự, có chữ và số..."
                      required
                      autoFocus
                    />
                    <button
                      type="button"
                      className="passwordToggleBtn"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      title={showNewPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showNewPassword ? '👁️' : '🙈'}
                    </button>
                  </div>

                  {/* Thanh đo độ an toàn mật khẩu */}
                  {newPassword.length > 0 && (() => {
                    const hasLetter = /[A-Za-z]/.test(newPassword);
                    const hasDigit = /\d/.test(newPassword);
                    const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);
                    const isMinLength = newPassword.length >= 8;
                    const isValid = isMinLength && hasLetter && hasDigit;

                    let strengthLevel = 'weak';
                    let strengthText = 'Yếu (Cần ≥ 8 ký tự, có cả chữ và số)';
                    let strengthColor = '#ef4444';
                    let progressWidth = '33%';

                    if (isValid) {
                      if (newPassword.length >= 10 && hasSpecial) {
                        strengthLevel = 'strong';
                        strengthText = 'Rất mạnh (Tối ưu an toàn)';
                        strengthColor = '#10b981';
                        progressWidth = '100%';
                      } else {
                        strengthLevel = 'medium';
                        strengthText = 'Đạt chuẩn (An toàn)';
                        strengthColor = '#0f766e';
                        progressWidth = '75%';
                      }
                    }

                    return (
                      <div style={{ margin: '8px 0 12px' }}>
                        <div style={{ height: 4, width: '100%', background: '#e2e8f0', borderRadius: 2, overflow: 'hidden' }}>
                          <div style={{
                            height: '100%',
                            width: progressWidth,
                            background: strengthColor,
                            transition: 'all 0.3s'
                          }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginTop: 4, color: '#64748b' }}>
                          <span>Độ mạnh: <b style={{ color: strengthColor }}>{strengthText}</b></span>
                          <span>{newPassword.length}/8 ký tự</span>
                        </div>
                      </div>
                    );
                  })()}

                  <label style={{ display: 'block', marginTop: 14, marginBottom: 6, fontWeight: 600 }}>Xác nhận mật khẩu mới</label>
                  <div className="passwordInputWrapper">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmNewPassword}
                      onChange={(e) => { setConfirmNewPassword(e.target.value); setError(''); }}
                      placeholder="Nhập lại mật khẩu mới..."
                      required
                    />
                    <button
                      type="button"
                      className="passwordToggleBtn"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      title={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showConfirmPassword ? '👁️' : '🙈'}
                    </button>
                  </div>

                  {error && <div className="formError" style={{ margin: '12px 0 6px' }}>{error}</div>}

                  <button className="primaryBtn large full" disabled={busy} type="submit" style={{ marginTop: 18 }}>
                    {busy ? 'Đang cập nhật...' : 'Xác nhận & Cập nhật mật khẩu'}
                  </button>

                  <button type="button" className="textBtn authSwitch" onClick={switchToLogin}>
                    ← Hủy & Quay lại đăng nhập
                  </button>
                </form>
              </div>
            )}

            {/* BƯỚC 4: THÀNH CÔNG */}
            {forgotStep === 4 && (
              <div className="emptyState" style={{ padding: '24px 0', textAlign: 'center' }}>
                <div style={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  background: '#dcfce7',
                  color: '#16a34a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px',
                  fontSize: 32,
                  fontWeight: 'bold',
                  boxShadow: '0 4px 12px rgba(22, 163, 74, 0.2)'
                }}>
                  ✓
                </div>
                <h2 style={{ fontSize: 22, color: '#0f172a', marginBottom: 8 }}>Đổi mật khẩu thành công!</h2>
                <p style={{ color: '#475569', fontSize: 14, lineHeight: 1.5, maxWidth: 360, margin: '0 auto 12px' }}>
                  Mật khẩu tài khoản <b>{forgotEmail}</b> đã được cập nhật an toàn. Mọi phiên đăng nhập cũ trên thiết bị khác đã được hủy bỏ.
                </p>
                {recoveredRole && (
                  <p style={{ fontSize: 12, color: '#0f766e', background: '#f0fdfa', padding: '6px 12px', borderRadius: 6, display: 'inline-block', marginBottom: 16 }}>
                    Đã chuẩn bị sẵn màn hình đăng nhập cho: <b>{recoveredRole === 'employer' ? 'Nhà tuyển dụng' : recoveredRole === 'admin' ? 'Quản trị viên' : 'Người tìm việc'}</b>
                  </p>
                )}
                <button
                  className="primaryBtn large full"
                  onClick={() => switchToLogin(recoveredRole)}
                  style={{ marginTop: 8 }}
                >
                  Đăng nhập ngay
                </button>
              </div>
            )}
          </div>
        ) : mode === 'register' && registerStep === 1 ? (
          /* ===================== ĐĂNG KÝ BƯỚC 1: CHỌN VAI TRÒ ===================== */
          <div>
            <div className="stepIndicator">
              <span>BƯỚC 1 / 2</span> · <span>LỰA CHỌN VAI TRÒ</span>
            </div>

            <h2 style={{ fontSize: 23, margin: '6px 0 8px' }}>Bạn tham gia với vai trò nào?</h2>
            <p className="authDesc" style={{ marginBottom: 16 }}>
              Chọn đúng mục tiêu để ViệcGần kích hoạt các tính năng phù hợp nhất cho bạn.
            </p>

            <div className="registerRoleGrid">
              {/* Card 1: Người tìm việc */}
              <div
                className={`roleOptionCard ${registerRole === 'worker' ? 'active' : ''}`}
                onClick={() => setRegisterRole('worker')}
              >
                <div className="roleCardHeader">
                  <div className="roleCardIconBox">👷‍♂️</div>
                  <div className="roleRadioCheck">
                    {registerRole === 'worker' && '✓'}
                  </div>
                </div>

                <span className="roleBadgePill">Dành cho cá nhân</span>
                <h3 className="roleCardTitle">Tôi muốn tìm việc làm</h3>
                <p className="roleCardDesc">
                  Người lao động, sinh viên muốn tìm ca làm linh hoạt, nhận thù lao nhanh theo ca/ngày.
                </p>

                <ul className="roleBenefitsList">
                  <li>
                    <span className="benefitCheck">✓</span>
                    <span>Tìm việc gần nhà theo bán kính km</span>
                  </li>
                  <li>
                    <span className="benefitCheck">✓</span>
                    <span>Nhận tiền công minh bạch, sòng phẳng</span>
                  </li>
                  <li>
                    <span className="benefitCheck">✓</span>
                    <span>Tích lũy hồ sơ uy tín, nhận việc dễ dàng</span>
                  </li>
                </ul>
              </div>

              {/* Card 2: Nhà tuyển dụng */}
              <div
                className={`roleOptionCard ${registerRole === 'employer' ? 'active' : ''}`}
                onClick={() => setRegisterRole('employer')}
              >
                <div className="roleCardHeader">
                  <div className="roleCardIconBox">🏢</div>
                  <div className="roleRadioCheck">
                    {registerRole === 'employer' && '✓'}
                  </div>
                </div>

                <span className="roleBadgePill">Dành cho cơ sở kinh doanh</span>
                <h3 className="roleCardTitle">Tôi muốn tuyển nhân sự</h3>
                <p className="roleCardDesc">
                  Chủ quán cafe, nhà hàng, cửa hàng, kho bãi hoặc doanh nghiệp cần tuyển nhân viên ca ngắn.
                </p>

                <ul className="roleBenefitsList">
                  <li>
                    <span className="benefitCheck">✓</span>
                    <span>Đăng tin tuyển dụng nhanh chỉ trong 2 phút</span>
                  </li>
                  <li>
                    <span className="benefitCheck">✓</span>
                    <span>Tiếp cận hàng ngàn lao động sẵn sàng đi làm</span>
                  </li>
                  <li>
                    <span className="benefitCheck">✓</span>
                    <span>Quản lý ứng viên và đánh giá hai chiều minh bạch</span>
                  </li>
                </ul>
              </div>
            </div>

            <button
              type="button"
              className="primaryBtn large full"
              style={{ fontSize: 14, fontWeight: 700 }}
              onClick={() => {
                setError('');
                setRegisterStep(2);
              }}
            >
              Tiếp tục đăng ký: {registerRole === 'worker' ? 'Người tìm việc' : 'Nhà tuyển dụng'} →
            </button>

            <button type="button" className="textBtn authSwitch" onClick={switchToLogin}>
              Đã có tài khoản? Đăng nhập ngay
            </button>
          </div>
        ) : mode === 'register' && registerStep === 2 ? (
          /* ===================== ĐĂNG KÝ BƯỚC 2: ĐIỀN THÔNG TIN ===================== */
          <div>
            {/* Banner hiển thị vai trò đã chọn và nút quay lại đổi */}
            <div className="registerRoleBanner">
              <div className="roleBannerInfo">
                <span className="roleBannerIcon">{registerRole === 'worker' ? '👷‍♂️' : '🏢'}</span>
                <div>
                  <div className="roleBannerTitle">
                    Vai trò: {registerRole === 'worker' ? 'Người tìm việc (Lao động)' : 'Nhà tuyển dụng (Doanh nghiệp)'}
                  </div>
                  <div className="roleBannerSub">
                    {registerRole === 'worker' ? 'Tìm ca làm ngắn hạn linh hoạt' : 'Đăng tin & tuyển dụng nhân sự'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="changeRoleLink"
                onClick={() => setRegisterStep(1)}
                title="Quay lại chọn vai trò khác"
              >
                ← Đổi vai trò
              </button>
            </div>

            <div className="stepIndicator">
              <span>BƯỚC 2 / 2</span> · <span>THÔNG TIN TÀI KHOẢN</span>
            </div>

            {/* Ghi chú về việc hỗ trợ 1 Gmail & SĐT cho cả 2 vai trò độc lập */}
            <div
              style={{
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: 10,
                padding: '10px 14px',
                margin: '12px 0 16px',
                fontSize: 12,
                color: '#166534',
                lineHeight: 1.5,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8
              }}
            >
              <span style={{ fontSize: 16 }}>💡</span>
              <div>
                <b>Hỗ trợ đa vai trò với 1 Email & SĐT:</b> Bạn hoàn toàn có thể dùng chung Email và Số điện thoại đã đăng ký {registerRole === 'worker' ? 'Nhà tuyển dụng' : 'Người lao động'} để tạo thêm tài khoản này. Hai tài khoản hoàn toàn độc lập, thông tin và hồ sơ tách biệt tuyệt đối!
              </div>
            </div>

            <h2>
              {registerRole === 'worker' ? 'Đăng ký Người tìm việc' : 'Đăng ký Nhà tuyển dụng'}
            </h2>
            <p className="authDesc">
              {registerRole === 'worker'
                ? 'Nhập thông tin cá nhân chính xác để được cấp huy hiệu hồ sơ uy tín.'
                : 'Thông tin cơ sở kinh doanh rõ ràng giúp thu hút ứng viên chất lượng nhất.'}
            </p>

            <form onSubmit={submit}>
              {/* Tải ảnh đại diện */}
              <label>
                {registerRole === 'worker'
                  ? 'Ảnh đại diện: Chân dung áo có cổ (Bắt buộc)'
                  : 'Ảnh đại diện: Chân dung áo có cổ Người đại diện (Bắt buộc)'}{' '}
                <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <div className="avatarUploadWrap">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="avatarThumb" />
                ) : (
                  <div className="avatarThumb">{registerRole === 'worker' ? '👤' : '👔'}</div>
                )}
                <div style={{ flex: 1 }}>
                  <div className="collarNotice">
                    {registerRole === 'worker'
                      ? '👕 Bắt buộc: Ảnh chụp rõ mặt, mặc áo có cổ lịch sự để làm ảnh đại diện trên hồ sơ và đối chiếu duyệt tài khoản.'
                      : '👕 Bắt buộc: Ảnh chụp rõ mặt người đại diện, mặc áo có cổ lịch sự để làm ảnh đại diện hồ sơ và đối chiếu với ảnh CCCD.'}
                  </div>
                  <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="outlineBtn"
                      style={{ fontSize: 12, padding: '5px 10px' }}
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      {avatarUrl ? 'Đổi ảnh khác' : 'Tải ảnh từ máy'}
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        className="textBtn"
                        style={{ fontSize: 12, color: '#ef4444' }}
                        onClick={() => setAvatarUrl('')}
                      >
                        Xóa ảnh
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="file"
                  ref={avatarInputRef}
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleFileChange(e, setAvatarUrl)}
                />
              </div>

              {/* HÌNH ẢNH QUÁN: ĐỂ LÀM ẢNH ĐẠI DIỆN TRÊN WEB */}
              {registerRole === 'employer' && (
                <div style={{ marginTop: 16, marginBottom: 6 }}>
                  <label style={{ display: 'block', marginBottom: 6 }}>
                    Hình ảnh quán / Cơ sở kinh doanh (Để làm ảnh đại diện trên web) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div className="avatarUploadWrap" style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: 10, border: '1px dashed #cbd5e1' }}>
                    {businessPhoto ? (
                      <img src={businessPhoto} alt="Hình ảnh quán" className="avatarThumb" style={{ width: 84, height: 84, borderRadius: 10, objectFit: 'cover' }} />
                    ) : (
                      <div className="avatarThumb" style={{ width: 84, height: 84, borderRadius: 10, fontSize: 36, background: '#f1f5f9' }}>🏪</div>
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, color: '#475569', lineHeight: 1.5 }}>
                        📸 <b>Bắt buộc:</b> Tải lên ảnh chụp mặt tiền quán, không gian cơ sở hoặc biển hiệu cửa hàng. Ảnh này sẽ dùng làm <b>ảnh đại diện thương hiệu hiển thị trên web</b> cho tất cả tin tuyển dụng của bạn.
                      </div>
                      <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="outlineBtn"
                          style={{ fontSize: 12, padding: '5px 12px' }}
                          onClick={() => businessPhotoInputRef.current?.click()}
                        >
                          {businessPhoto ? 'Đổi ảnh quán khác' : 'Tải ảnh quán từ máy'}
                        </button>
                        {businessPhoto && (
                          <button
                            type="button"
                            className="textBtn"
                            style={{ fontSize: 12, color: '#ef4444' }}
                            onClick={() => setBusinessPhoto('')}
                          >
                            Xóa ảnh
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="file"
                      ref={businessPhotoInputRef}
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleFileChange(e, setBusinessPhoto)}
                    />
                  </div>
                </div>
              )}

              {/* Tên cơ sở nếu là Nhà tuyển dụng */}
              {registerRole === 'employer' && (
                <>
                  <label>Tên cơ sở kinh doanh / Doanh nghiệp <span style={{ color: '#ef4444' }}>*</span></label>
                  <input
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Ví dụ: Quán Cà Phê The Corner, Bếp Nhà Mộc..."
                    required
                  />
                </>
              )}

              {/* Họ tên */}
              <label>
                {registerRole === 'worker' ? 'Họ và tên người tìm việc' : 'Họ và tên người quản lý / liên hệ'} <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ví dụ: Nguyễn Văn A"
                required
              />

              {/* Số điện thoại và độ tuổi */}
              <div className="formGrid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
                <div>
                  <label>
                    Số điện thoại <small style={{ color: phone.length === 10 ? '#0f766e' : '#b42318' }}>({phone.length}/10 số)</small> <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="0912345678"
                    type="tel"
                    required
                  />
                </div>
                <div>
                  <label>Độ tuổi <span style={{ color: '#ef4444' }}>*</span></label>
                  <input
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    type="number"
                    min={registerRole === 'employer' ? 18 : 16}
                    max="80"
                    placeholder="20"
                    required
                  />
                </div>
              </div>

              {/* Địa chỉ */}
              <label style={{ marginTop: 12, display: 'block' }}>
                {registerRole === 'worker' ? 'Địa chỉ thường trú / Nơi ở hiện tại' : 'Địa chỉ trụ sở / Địa chỉ cơ sở kinh doanh'} <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={registerRole === 'worker' ? 'Ví dụ: 54 Triều Khúc, Thanh Xuân, Hà Nội' : 'Ví dụ: Số 12 Chùa Bộc, Đống Đa, Hà Nội'}
                maxLength={300}
                required
              />

              {/* Xác minh Căn cước công dân (CCCD 2 mặt) */}
              <label style={{ marginTop: 14, display: 'block' }}>
                {registerRole === 'worker'
                  ? 'Xác minh Căn cước công dân (CCCD / CMND 2 mặt)'
                  : 'Giấy tờ xác minh cơ sở hoặc CCCD đại diện (2 mặt)'}
              </label>
              <div className="cccdGrid">
                <div
                  className={`uploadCard ${idCardFront ? 'hasImage' : ''}`}
                  onClick={() => frontInputRef.current?.click()}
                >
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>🪪 Mặt trước</div>
                  {idCardFront ? (
                    <div className="uploadPreviewBox"><img src={idCardFront} alt="Mặt trước" /></div>
                  ) : (
                    <div style={{ padding: '20px 0', color: '#64748b', fontSize: 12 }}>Nhấp để tải ảnh mặt trước</div>
                  )}
                  <input
                    type="file"
                    ref={frontInputRef}
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFileChange(e, setIdCardFront)}
                  />
                </div>

                <div
                  className={`uploadCard ${idCardBack ? 'hasImage' : ''}`}
                  onClick={() => backInputRef.current?.click()}
                >
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>🪪 Mặt sau</div>
                  {idCardBack ? (
                    <div className="uploadPreviewBox"><img src={idCardBack} alt="Mặt sau" /></div>
                  ) : (
                    <div style={{ padding: '20px 0', color: '#64748b', fontSize: 12 }}>Nhấp để tải ảnh mặt sau</div>
                  )}
                  <input
                    type="file"
                    ref={backInputRef}
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFileChange(e, setIdCardBack)}
                  />
                </div>
              </div>
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '8px 12px',
                marginTop: 8,
                fontSize: 12,
                color: '#475569',
                lineHeight: 1.5
              }}>
                🔒 <b>Quy định bảo mật hồ sơ:</b> Sau khi đăng ký thành công, thông tin định danh (ảnh đại diện áo có cổ, ảnh CCCD 2 mặt, số điện thoại, độ tuổi, họ tên và địa chỉ) sẽ được cố định để Ban quản trị đối soát, phê duyệt và đảm bảo uy tín trên sàn.
              </div>

              {/* Email */}
              <label style={{ marginTop: 14, display: 'block' }}>
                Địa chỉ Email <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                placeholder="tenban@email.com"
                required
              />

              {/* Mật khẩu */}
              <div className="labelRow">
                <label>Mật khẩu (tối thiểu 6 ký tự) <span style={{ color: '#ef4444' }}>*</span></label>
              </div>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                placeholder="Nhập mật khẩu an toàn"
                required
              />

              {error && <div className="formError" style={{ margin: '12px 0' }}>{error}</div>}

              <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                <button
                  type="button"
                  className="outlineBtn"
                  style={{ flex: 1, padding: 12 }}
                  onClick={() => setRegisterStep(1)}
                >
                  ← Đổi vai trò
                </button>
                <button
                  className="primaryBtn large"
                  style={{ flex: 2 }}
                  disabled={busy}
                  type="submit"
                >
                  {busy ? 'Đang tạo tài khoản...' : 'Hoàn tất đăng ký'}
                </button>
              </div>

              <button type="button" className="textBtn authSwitch" onClick={switchToLogin}>
                Đã có tài khoản? Đăng nhập ngay
              </button>
            </form>
          </div>
        ) : roleSelectionAccounts.length > 0 ? (
          /* ===================== CHỌN VAI TRÒ ĐĂNG NHẬP (KHI CÓ CẢ 2 VAI TRÒ) ===================== */
          <div>
            <h2 style={{ fontSize: 20, margin: '6px 0 6px' }}>Chọn vai trò đăng nhập</h2>
            <p className="authDesc" style={{ marginBottom: 16 }}>
              Email <b>{email}</b> được đăng ký cho cả 2 vai trò. Bạn muốn truy cập với tư cách nào lúc này?
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {roleSelectionAccounts.map((acc) => (
                <div
                  key={acc.role}
                  onClick={() => handleSelectRoleLogin(acc.role)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '14px 16px',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: 12,
                    cursor: 'pointer',
                    background: '#ffffff',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                    transition: 'all 0.15s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#0f766e';
                    e.currentTarget.style.background = '#f0fdf4';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#cbd5e1';
                    e.currentTarget.style.background = '#ffffff';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: '50%',
                        background: acc.role === 'worker' ? '#ecfdf5' : '#eff6ff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 22,
                        overflow: 'hidden',
                        border: '2px solid #e2e8f0'
                      }}
                    >
                      {acc.avatarUrl ? (
                        <img src={acc.avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        acc.role === 'worker' ? '👷‍♂️' : '🏢'
                      )}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <b style={{ fontSize: 14, color: '#0f172a' }}>{acc.fullName}</b>
                        {acc.isVerified && <span style={{ color: '#0f766e', fontSize: 12 }} title="Đã xác thực CCCD">✓</span>}
                      </div>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: acc.role === 'worker' ? '#0f766e' : '#2563eb',
                          background: acc.role === 'worker' ? '#ecfdf5' : '#eff6ff',
                          padding: '2px 8px',
                          borderRadius: 10,
                          display: 'inline-block',
                          marginTop: 3
                        }}
                      >
                        {acc.roleLabel}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="primaryBtn"
                    style={{ padding: '7px 14px', fontSize: 12, borderRadius: 8 }}
                    disabled={busy}
                  >
                    {busy ? 'Đang vào...' : 'Vào tài khoản →'}
                  </button>
                </div>
              ))}
            </div>

            {error && <div className="formError" style={{ margin: '12px 0' }}>{error}</div>}

            <button
              type="button"
              className="textBtn authSwitch"
              onClick={() => setRoleSelectionAccounts([])}
              style={{ marginTop: 14 }}
            >
              ← Quay lại form đăng nhập
            </button>
          </div>
        ) : (
          /* ===================== CHẾ ĐỘ ĐĂNG NHẬP ===================== */
          <form onSubmit={submit}>
            <h2>Đăng nhập hệ thống</h2>
            <p className="authDesc">Truy cập để quản lý ca làm, hồ sơ và đơn ứng tuyển.</p>

            {/* Lựa chọn vai trò đăng nhập gọn gàng (3 vai trò: Lao động, Tuyển dụng, Quản trị viên) */}
            <div style={{ marginTop: 14, marginBottom: 12 }}>
              <label style={{ fontSize: 12, color: '#475569', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                VAI TRÒ ĐĂNG NHẬP:
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => { setLoginRole('worker'); setError(''); }}
                  style={{
                    padding: '8px 4px',
                    borderRadius: 8,
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: loginRole === 'worker' ? '2px solid #0f766e' : '1px solid #cbd5e1',
                    background: loginRole === 'worker' ? '#f0fdf4' : '#ffffff',
                    color: loginRole === 'worker' ? '#0f766e' : '#64748b',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    transition: 'all 0.15s'
                  }}
                >
                  <span style={{ fontSize: 16 }}>👷‍♂️</span>
                  <span>Người lao động</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setLoginRole('employer'); setError(''); }}
                  style={{
                    padding: '8px 4px',
                    borderRadius: 8,
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: loginRole === 'employer' ? '2px solid #0f766e' : '1px solid #cbd5e1',
                    background: loginRole === 'employer' ? '#f0fdf4' : '#ffffff',
                    color: loginRole === 'employer' ? '#0f766e' : '#64748b',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    transition: 'all 0.15s'
                  }}
                >
                  <span style={{ fontSize: 16 }}>🏢</span>
                  <span>Nhà tuyển dụng</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setLoginRole('admin'); setError(''); }}
                  style={{
                    padding: '8px 4px',
                    borderRadius: 8,
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: loginRole === 'admin' ? '2px solid #4f46e5' : '1px solid #cbd5e1',
                    background: loginRole === 'admin' ? '#eef2ff' : '#ffffff',
                    color: loginRole === 'admin' ? '#4f46e5' : '#64748b',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    transition: 'all 0.15s'
                  }}
                >
                  <span style={{ fontSize: 16 }}>🛡️</span>
                  <span>Quản trị viên</span>
                </button>
              </div>

              {loginRole === 'admin' && (
                <div
                  style={{
                    marginTop: 8,
                    padding: '8px 12px',
                    background: '#eef2ff',
                    borderRadius: 8,
                    border: '1px solid #c7d2fe',
                    fontSize: 11.5,
                    color: '#3730a3',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <span style={{ fontSize: 14 }}>🛡️</span>
                  <span>Đăng nhập dành cho <b>Ban Quản trị hệ thống ViệcGần</b>.</span>
                </div>
              )}
            </div>

            <label style={{ marginTop: 12, display: 'block' }}>Địa chỉ Email</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder={loginRole === 'admin' ? 'admin@viecgan.local hoặc email admin' : 'tenban@email.com'}
              required
            />

            <div className="labelRow">
              <label>Mật khẩu</label>
              <button
                type="button"
                className="textBtn miniForgotBtn"
                onClick={() => {
                  setMode('forgot');
                  setForgotStep(1);
                  setForgotEmail(email);
                  setError('');
                }}
              >
                Quên mật khẩu?
              </button>
            </div>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="Mật khẩu"
              required
            />

            {error && <div className="formError" style={{ margin: '10px 0' }}>{error}</div>}

            <button className="primaryBtn large full" disabled={busy} type="submit" style={{ marginTop: 14 }}>
              {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>

            <button
              type="button"
              className="textBtn authSwitch"
              onClick={() => switchToRegister('worker')}
            >
              Chưa có tài khoản? Đăng ký ngay
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
