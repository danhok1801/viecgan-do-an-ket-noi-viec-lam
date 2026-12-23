import React, { useState, useRef, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

export default function ReportModal({
  isOpen,
  onClose,
  close,
  targetUserId = null,
  targetName = '',
  targetPhone = '',
  targetEmail = '',
  targetUser = null,
  jobId = null,
  jobTitle = '',
  onSuccess
}) {
  const { user, notify } = useAuth();
  const effectiveIsOpen = isOpen !== undefined ? isOpen : true;
  const handleClose = onClose || close;
  const effTargetUserId = targetUserId || targetUser?.id || null;
  const effTargetName = targetName || targetUser?.fullName || targetUser?.name || '';
  const effTargetPhone = targetPhone || targetUser?.phone || '';
  const effTargetEmail = targetEmail || targetUser?.email || '';
  const effJobTitle = jobTitle || targetUser?.jobTitle || '';

  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [evidenceFileName, setEvidenceFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (effectiveIsOpen) {
      setCategory('');
      setDescription('');
      setEvidenceUrl('');
      setEvidenceFileName('');
    }
  }, [effectiveIsOpen]);

  if (!effectiveIsOpen) return null;

  const isWorker = user?.role === 'worker';

  const defaultCategories = isWorker
    ? [
        'Không thanh toán tiền lương / Bùng tiền công',
        'Chậm thanh toán tiền công',
        'Yêu cầu đặt cọc tiền trái quy định',
        'Địa điểm, giờ giấc hoặc công việc sai lệch so với tin đăng',
        'Thái độ xúc phạm / Quấy rối / Ngược đãi',
        'Khác'
      ]
    : [
        'Bùng ca / Đã nhận việc nhưng không đến làm',
        'Đến muộn / Tự ý bỏ về giữa ca',
        'Gây thiệt hại tài sản / Làm hư hỏng trang thiết bị',
        'Thái độ thô lỗ / Không hợp tác với cơ sở',
        'Gian lận thông tin / Làm sai thỏa thuận',
        'Khác'
      ];

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      notify?.('Vui lòng chọn tập tin hình ảnh (JPG, PNG, WEBP...).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Tối ưu hóa kích thước ảnh để gửi nhanh và Admin đọc mượt mà
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDimension = 1600;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setEvidenceUrl(dataUrl);
        setEvidenceFileName(file.name);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setEvidenceUrl('');
    setEvidenceFileName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!jobId) {
      notify?.('Không xác định được công việc liên quan. Vui lòng mở khiếu nại từ ca làm việc cụ thể.');
      return;
    }
    if (!effTargetUserId) {
      notify?.('Không xác định được đối tượng bị khiếu nại.');
      return;
    }

    const cat = category || defaultCategories[0];
    if (!cat) {
      notify?.('Vui lòng chọn lý do khiếu nại.');
      return;
    }
    if (!description.trim()) {
      notify?.('Vui lòng nhập mô tả chi tiết sự việc để Ban Quản trị xác minh.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api('/reports', {
        method: 'POST',
        body: JSON.stringify({
          jobId,
          targetUserId: effTargetUserId,
          category: cat,
          description: description.trim(),
          evidenceUrl: evidenceUrl.trim() || null
        })
      });
      notify?.(res.message || 'Đã gửi khiếu nại thành công! Ban Quản trị sẽ xem xét và đưa ra phán quyết.');
      onSuccess?.();
      handleClose?.();
      setDescription('');
      setEvidenceUrl('');
      setEvidenceFileName('');
      setCategory('');
    } catch (err) {
      notify?.(err.message || 'Không thể gửi khiếu nại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="overlay"
      onClick={handleClose}
      style={{
        zIndex: 1300,
        background: 'rgba(0,0,0,0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
      }}
    >
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 540,
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '24px 28px',
          borderRadius: 16,
          boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid #f1f5f9', paddingBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 22 }}>🚩</span>
            <div>
              <h3 style={{ margin: 0, fontSize: 18, color: '#b91c1c' }}>
                Khiếu nại trong ca làm việc
              </h3>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Giải quyết tranh chấp minh bạch giữa Nhà tuyển dụng & Người lao động
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            style={{
              border: 'none',
              background: '#f1f5f9',
              borderRadius: '50%',
              width: 30,
              height: 30,
              cursor: 'pointer',
              fontWeight: 700
            }}
          >
            ✕
          </button>
        </div>

        {/* KHUNG THÔNG TIN CÔNG VIỆC & ĐỐI TƯỢNG (RÀNG BUỘC THEO CA LÀM ĐÃ NHẬN) */}
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 12,
            padding: '14px 16px',
            marginBottom: 16,
            fontSize: 13,
            color: '#991b1b'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 16 }}>📌</span>
            <div>
              <span style={{ color: '#64748b', fontSize: 12, fontWeight: 500 }}>Công việc liên quan:</span>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>
                {effJobTitle || `Công việc #${jobId}`}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 8, borderTop: '1px dashed #fecaca' }}>
            <span style={{ fontSize: 16 }}>👤</span>
            <div>
              <span style={{ color: '#64748b', fontSize: 12, fontWeight: 500 }}>
                {isWorker ? 'Nhà tuyển dụng bị khiếu nại:' : 'Người lao động bị khiếu nại:'}
              </span>
              <div style={{ fontWeight: 700, color: '#b91c1c', fontSize: 14 }}>
                {effTargetName || 'Đối tác ca làm việc'}
                {(effTargetPhone || effTargetEmail) && (
                  <span style={{ fontWeight: 400, color: '#475569', fontSize: 12, marginLeft: 6 }}>
                    ({[effTargetPhone, effTargetEmail].filter(Boolean).join(' · ')})
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 8, fontSize: 11, color: '#7f1d1d', fontStyle: 'italic' }}>
            🛡️ Đơn khiếu nại này được liên kết trực tiếp với ca làm việc giữa hai bên để Ban Quản trị đối chiếu bằng chứng và xử lý trừ điểm uy tín nếu có vi phạm.
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* MỤC 1: LÝ DO / PHÂN LOẠI */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Lý do khiếu nại <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <select
              value={category || defaultCategories[0]}
              onChange={(e) => setCategory(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: 14,
                outline: 'none',
                background: '#fff',
                boxSizing: 'border-box'
              }}
            >
              {defaultCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* MỤC 2: MÔ TẢ CHI TIẾT */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Mô tả chi tiết sự việc <span style={{ color: '#dc2626' }}>*</span>
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Vui lòng mô tả rõ thời gian xảy ra, thỏa thuận ban đầu, diễn biến sự việc và yêu cầu giải quyết cụ thể..."
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                lineHeight: 1.5,
                outline: 'none',
                boxSizing: 'border-box'
              }}
              required
            />
          </div>

          {/* MỤC 3: ẢNH CHỤP BẰNG CHỨNG */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Ảnh chụp bằng chứng
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />

            {!evidenceUrl ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: '2px dashed #94a3b8',
                  borderRadius: 10,
                  padding: '18px 14px',
                  textAlign: 'center',
                  background: '#f8fafc',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#0f766e')}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#94a3b8')}
              >
                <div style={{ fontSize: 26, marginBottom: 4 }}>📸</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#0f766e' }}>
                  Bấm vào đây để tải ảnh chụp bằng chứng từ máy
                </div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                  Hỗ trợ chụp màn hình tin nhắn, biên lai chuyển khoản, ảnh hiện trường (JPG, PNG, WEBP)
                </div>
              </div>
            ) : (
              <div
                style={{
                  border: '1px solid #cbd5e1',
                  borderRadius: 10,
                  padding: 10,
                  background: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12
                }}
              >
                <img
                  src={evidenceUrl}
                  alt="Bằng chứng"
                  style={{
                    width: 70,
                    height: 70,
                    objectFit: 'cover',
                    borderRadius: 8,
                    border: '1px solid #e2e8f0'
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#166534', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span>✅ Đã tải lên ảnh bằng chứng</span>
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: '#64748b',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      marginTop: 2
                    }}
                  >
                    {evidenceFileName || 'Ảnh chụp bằng chứng'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  style={{
                    border: '1px solid #fecaca',
                    background: '#fef2f2',
                    color: '#dc2626',
                    borderRadius: 6,
                    padding: '6px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  ✕ Gỡ ảnh
                </button>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="outlineBtn"
              onClick={handleClose}
              disabled={submitting}
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="primaryBtn dangerBtn"
              disabled={submitting}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Icon name="shield" size={15} />
              {submitting ? 'Đang gửi...' : 'Gửi khiếu nại đến BQT'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
