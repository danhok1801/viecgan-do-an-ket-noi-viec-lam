import React from 'react';

export function Footer() {
  return (
    <footer
      aria-label="Trung tâm hỗ trợ trực tiếp"
      style={{
        width: '100%',
        background: '#f8fafc',
        borderTop: '1px solid #e2e8f0',
        padding: '36px 16px 44px',
        marginTop: 'auto',
        boxSizing: 'border-box'
      }}
    >
      <div
        style={{
          maxWidth: 1100,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 2 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#0f766e',
              background: '#ccfbf1',
              padding: '6px 18px',
              borderRadius: 9999,
              border: '1px solid #99f6e4'
            }}
          >
            📍 TRUNG TÂM HỖ TRỢ TRỰC TIẾP TẠI HÀ NỘI
          </span>
        </div>

        {/* Lưới 3 khối hình (Phân chia 3 hình to, rõ ràng, hiện đại) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 20,
            width: '100%'
          }}
        >
          {/* HÌNH 1: TRỤ SỞ LÀM VIỆC */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: 16,
              border: '2px solid #e2e8f0',
              padding: '24px 22px',
              boxShadow: '0 10px 25px -4px rgba(0, 0, 0, 0.06), 0 4px 6px -2px rgba(0, 0, 0, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 5, background: '#0f766e' }} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: '#ecfdf5',
                    border: '2px solid #a7f3d0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 10px rgba(15, 118, 110, 0.12)',
                    flexShrink: 0
                  }}
                >
                  <svg
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#0f766e"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path
                      d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"
                      fill="#ccfbf1"
                    />
                    <circle cx="12" cy="10" r="3.2" fill="#0f766e" stroke="#ffffff" strokeWidth="1.5" />
                  </svg>
                </div>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', color: '#0f766e', textTransform: 'uppercase' }}>
                    ĐỊA CHỈ TRỰC TIẾP
                  </span>
                  <h3 style={{ fontSize: 19, fontWeight: 800, color: '#0f172a', margin: '2px 0 0' }}>
                    Trụ sở làm việc
                  </h3>
                </div>
              </div>

              <div
                style={{
                  fontSize: 16.5,
                  fontWeight: 700,
                  color: '#0f172a',
                  lineHeight: 1.5,
                  padding: '14px 16px',
                  background: '#f8fafc',
                  borderRadius: 10,
                  border: '1px solid #e2e8f0'
                }}
              >
                📍 54 Triều Khúc, Thanh Xuân, Hà Nội
              </div>
            </div>

            <a
              href="https://www.google.com/maps/search/?api=1&query=54+Tri%E1%BB%81u+Kh%C3%BAc,+Thanh+Xu%C3%A2n,+H%C3%A0+N%E1%BB%99i"
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '11px 16px',
                borderRadius: 8,
                background: '#0f766e',
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 700,
                textDecoration: 'none'
              }}
            >
              Xem chỉ đường Google Maps →
            </a>
          </div>

          {/* HÌNH 2: ĐƯỜNG DÂY NÓNG */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: 16,
              border: '2px solid #e2e8f0',
              padding: '24px 22px',
              boxShadow: '0 10px 25px -4px rgba(0, 0, 0, 0.06), 0 4px 6px -2px rgba(0, 0, 0, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 5, background: '#dc2626' }} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: '#fef2f2',
                    border: '2px solid #fecaca',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 10px rgba(220, 38, 38, 0.12)',
                    flexShrink: 0
                  }}
                >
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path
                      d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
                      fill="#fee2e2"
                    />
                  </svg>
                </div>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', color: '#dc2626', textTransform: 'uppercase' }}>
                    HOTLINE 24/7
                  </span>
                  <h3 style={{ fontSize: 19, fontWeight: 800, color: '#0f172a', margin: '2px 0 0' }}>
                    Đường dây nóng
                  </h3>
                </div>
              </div>

              <div
                style={{
                  fontSize: 23,
                  fontWeight: 900,
                  color: '#dc2626',
                  lineHeight: 1.4,
                  padding: '14px 16px',
                  background: '#fff1f2',
                  borderRadius: 10,
                  border: '1px solid #ffe4e6',
                  letterSpacing: '0.8px'
                }}
              >
                📞 0378453189
              </div>
            </div>

            <a
              href="tel:0378453189"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '11px 16px',
                borderRadius: 8,
                background: '#dc2626',
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 700,
                textDecoration: 'none'
              }}
            >
              Bấm gọi ngay: 0378453189
            </a>
          </div>

          {/* HÌNH 3: HỘP THƯ ĐIỆN TỬ */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: 16,
              border: '2px solid #e2e8f0',
              padding: '24px 22px',
              boxShadow: '0 10px 25px -4px rgba(0, 0, 0, 0.06), 0 4px 6px -2px rgba(0, 0, 0, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 5, background: '#2563eb' }} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: '#eff6ff',
                    border: '2px solid #bfdbfe',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 10px rgba(37, 99, 235, 0.12)',
                    flexShrink: 0
                  }}
                >
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="3" fill="#dbeafe" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </div>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', color: '#2563eb', textTransform: 'uppercase' }}>
                    EMAIL HỖ TRỢ
                  </span>
                  <h3 style={{ fontSize: 19, fontWeight: 800, color: '#0f172a', margin: '2px 0 0' }}>
                    Hộp thư điện tử
                  </h3>
                </div>
              </div>

              <div
                style={{
                  fontSize: 17,
                  fontWeight: 700,
                  color: '#1d4ed8',
                  lineHeight: 1.4,
                  padding: '14px 16px',
                  background: '#f0f9ff',
                  borderRadius: 10,
                  border: '1px solid #e0f2fe',
                  wordBreak: 'break-all'
                }}
              >
                ✉️ dqdanh18@gmail.com
              </div>
            </div>

            <a
              href="mailto:dqdanh18@gmail.com"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '11px 16px',
                borderRadius: 8,
                background: '#2563eb',
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 700,
                textDecoration: 'none'
              }}
            >
              Gửi email: dqdanh18@gmail.com
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
