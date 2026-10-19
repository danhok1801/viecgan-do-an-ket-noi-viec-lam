import React, { useState, useEffect, useCallback } from 'react';
import { api, formatMoney } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';

export default function AdminApplications() {
  const { notify } = useAuth();
  const [applications, setApplications] = useState([]);
  const [busy, setBusy] = useState(true);
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api('/admin/overview');
      setApplications(res.applications || []);
    } catch (e) {
      notify?.(e.message || 'Lỗi khi tải danh sách đơn ứng tuyển.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = applications.filter((a) => {
    if (filter === 'all') return true;
    return a.status === filter;
  });

  const statusLabel = {
    pending: 'Đang chờ',
    accepted: 'Đã nhận',
    rejected: 'Từ chối',
    cancelled: 'Đã hủy',
    completed: 'Hoàn thành',
    no_show: 'Không đến làm'
  };

  const statusClass = {
    pending: 'pending',
    accepted: 'open',
    rejected: 'danger',
    cancelled: 'muted',
    completed: 'open',
    no_show: 'danger'
  };

  return (
    <div>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small">QUẢN TRỊ VIÊN · ĐƠN ỨNG TUYỂN</div>
          <h1>Quản lý Đơn ứng tuyển toàn sàn</h1>
          <p>Giám sát tiến trình ghép nối việc làm giữa người lao động và nhà tuyển dụng.</p>
        </div>
      </div>

      <div className="adminTabs" style={{ marginTop: 16, marginBottom: 16 }}>
        <button
          type="button"
          className={filter === 'all' ? 'selected' : ''}
          onClick={() => setFilter('all')}
        >
          Tất cả ({applications.length})
        </button>
        <button
          type="button"
          className={filter === 'pending' ? 'selected' : ''}
          onClick={() => setFilter('pending')}
        >
          Đang chờ ({applications.filter((a) => a.status === 'pending').length})
        </button>
        <button
          type="button"
          className={filter === 'accepted' ? 'selected' : ''}
          onClick={() => setFilter('accepted')}
        >
          Đã nhận ({applications.filter((a) => a.status === 'accepted').length})
        </button>
        <button
          type="button"
          className={filter === 'completed' ? 'selected' : ''}
          onClick={() => setFilter('completed')}
        >
          Hoàn thành ({applications.filter((a) => a.status === 'completed').length})
        </button>
        <button
          type="button"
          className={filter === 'rejected' ? 'selected' : ''}
          onClick={() => setFilter('rejected')}
        >
          Từ chối ({applications.filter((a) => a.status === 'rejected').length})
        </button>
      </div>

      <div className="panel">
        {busy ? (
          <div className="emptyState">
            <div className="loadingBar" />
            <p>Đang tải danh sách đơn...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="emptyState" style={{ padding: '36px 12px' }}>
            <b>Không có đơn ứng tuyển nào trong mục này.</b>
          </div>
        ) : (
          filtered.map((a) => (
            <div
              key={a.id}
              className="adminRow"
              style={{ padding: '14px 0', borderBottom: '1px solid var(--line)' }}
            >
              <div className="companyLogo smallAvatar" style={{ borderRadius: 8 }}>
                {(a.company || 'N').charAt(0)}
              </div>

              <div className="adminRowMain">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <b style={{ fontSize: 14 }}>{a.title}</b>
                  <span style={{ fontSize: 13, color: 'var(--muted)' }}>({a.company})</span>
                </div>
                <span style={{ fontSize: 13, color: '#334155', marginTop: 3 }}>
                  Ứng viên: <b>{a.worker_name || a.full_name}</b> · SĐT: {a.worker_phone || a.phone || 'Chưa có'} · Ca: {a.shift}
                </span>
                <small style={{ fontSize: 12, color: 'var(--brand)', marginTop: 2 }}>
                  Mức lương: {formatMoney(a.pay)}/ca · Địa điểm: {a.location}
                </small>
              </div>

              <span className={`status ${statusClass[a.status] || 'pending'}`} style={{ fontSize: 12 }}>
                {statusLabel[a.status] || a.status}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
