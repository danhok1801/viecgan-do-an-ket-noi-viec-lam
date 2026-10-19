import React, { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

export default function ReportModal({
  isOpen,
  onClose,
  targetUserId = null,
  targetName = '',
  jobId = null,
  jobTitle = '',
  onSuccess
}) {
  const { user, notify } = useAuth();
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const isWorker = user?.role === 'worker';

  const defaultCategories = isWorker
    ? [
        'Tin tuyển dụng sai sự thật / Lừa đảo',
        'Không thanh toán tiền lương / Bùng tiền công',
        'Yêu cầu đặt cọc tiền trái quy định',
        'Địa điểm hoặc giờ giấc không đúng như thỏa thuận',
        'Hành vi xúc phạm / Quấy rối',
        'Khác'
      ]
    : [
        'Bùng ca / Đã nhận việc nhưng không đến làm',
        'Đến muộn / Tự ý bỏ về giữa ca',
        'Gian lận / Giả mạo thông tin ứng viên',
        'Gây thiệt hại tài sản / Làm hư hỏng đồ cơ sở',
        'Thái độ thô lỗ / Không hợp tác',
        'Khác'
      ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cat = category || defaultCategories[0];
    if (!cat) {
      notify?.('Vui lòng chọn lý do khiếu nại.');
      return;
    }
    if (!description.trim()) {
      notify?.('Vui lòng nhập mô tả chi tiết sự cố để Ban quản trị xác minh.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api('/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetUserId,
          jobId,
          category: cat,
          description: description.trim(),
          evidenceUrl: evidenceUrl.trim() || null
        })
      });
      notify?.(res.message || 'Đã gửi khiếu nại thành công! Ban quản trị sẽ sớm xem xét.');
      onSuccess?.();
      onClose?.();
      setDescription('');
      setEvidenceUrl('');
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
      onClick={onClose}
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
          maxWidth: 520,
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
                Gửi báo cáo & Khiếu nại
              </h3>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Hệ thống tiếp nhận và giải quyết tranh chấp công bằng
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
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

        {/* Thông tin đối tượng bị khiếu nại */}
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 10,
            padding: '12px 14px',
            marginBottom: 16,
            fontSize: 13,
            color: '#991b1b'
          }}
        >
          {jobTitle && (
            <div style={{ marginBottom: 4 }}>
              <b>Công việc liên quan:</b> {jobTitle}
            </div>
          )}
          {targetName && (
            <div>
              <b>Đối tượng bị khiếu nại:</b> {targetName} ({isWorker ? 'Nhà tuyển dụng' : 'Người lao động'})
            </div>
          )}
          {!jobTitle && !targetName && (
            <div>
              <b>Khiếu nại gửi tới:</b> Ban Quản Trị Hệ Thống ViệcGần
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Lý do / Phân loại sự cố <span style={{ color: '#dc2626' }}>*</span>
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
                background: '#fff'
              }}
            >
              {defaultCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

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

          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
              Đường link bằng chứng / Ảnh chụp màn hình (tùy chọn)
            </label>
            <input
              type="text"
              value={evidenceUrl}
              onChange={(e) => setEvidenceUrl(e.target.value)}
              placeholder="Dán link ảnh chụp tin nhắn, biên lai hoặc tài liệu liên quan (nếu có)"
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="outlineBtn"
              onClick={onClose}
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
