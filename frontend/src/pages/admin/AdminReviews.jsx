import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';

export default function AdminReviews() {
  const { notify } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api('/admin/overview');
      setReviews(res.reviews || []);
    } catch (e) {
      notify?.(e.message || 'Lỗi khi tải danh sách nhận xét.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small">QUẢN TRỊ VIÊN · ĐÁNH GIÁ 2 CHIỀU</div>
          <h1>Quản lý Nhận xét & Đánh giá sao</h1>
          <p>Xem đánh giá giữa người lao động và cơ sở tuyển dụng sau khi hoàn thành các ca làm việc.</p>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 20 }}>
        {busy ? (
          <div className="emptyState">
            <div className="loadingBar" />
            <p>Đang tải danh sách đánh giá...</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="emptyState" style={{ padding: '36px 12px' }}>
            <span style={{ fontSize: 32 }}>⭐</span>
            <b>Chưa có đánh giá nào trên hệ thống.</b>
          </div>
        ) : (
          reviews.map((r) => (
            <div
              key={r.id}
              className="adminRow"
              style={{ padding: '16px 0', borderBottom: '1px solid var(--line)' }}
            >
              <div className="adminRowMain">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <b style={{ fontSize: 14 }}>{r.reviewer_name || 'Người đánh giá'}</b>
                  <span style={{ color: '#f59e0b', fontWeight: 700, fontSize: 14 }}>
                    {'★'.repeat(r.rating || 5)}{'☆'.repeat(5 - (r.rating || 5))} ({r.rating || 5}★)
                  </span>
                </div>
                <p style={{ fontSize: 14, color: '#334155', margin: '6px 0', lineHeight: 1.5 }}>
                  "{r.comment || 'Không có nhận xét chi tiết.'}"
                </p>
                <small style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Đối tượng được đánh giá: <b>{r.target_name || 'Đối tác'}</b> · Ca làm: <b>{r.job_title || 'Ca làm'}</b>
                </small>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
