import React from 'react';
import Icon from './Icon';
import { countActiveFilters, DEFAULT_FILTERS } from './AdvancedJobFilter';

export default function SidebarJobFilter({
  filters,
  setFilters,
  categories = [],
  locations = [],
  totalResults = 0,
  onReset
}) {
  const activeCount = countActiveFilters(filters);

  const update = (key, val) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
  };

  const handleReset = () => {
    if (onReset) onReset();
    else setFilters(DEFAULT_FILTERS);
  };

  return (
    <aside
      className="sidebarFilter"
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 16,
        padding: '20px 18px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
        position: 'sticky',
        top: 86,
        height: 'fit-content'
      }}
    >
      {/* Tiêu đề & Nút đặt lại */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ fontSize: 16 }}>⚙️</span>
          <b style={{ fontSize: 14, color: '#0f172a' }}>Bộ lọc nâng cao</b>
          {activeCount > 0 && (
            <span
              style={{
                background: 'var(--brand, #0f766e)',
                color: '#ffffff',
                borderRadius: 12,
                padding: '1px 7px',
                fontSize: 11,
                fontWeight: 800
              }}
            >
              {activeCount}
            </span>
          )}
        </div>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={handleReset}
            style={{
              fontSize: 11.5,
              color: '#64748b',
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: 6,
              padding: '4px 8px',
              cursor: 'pointer',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 3
            }}
          >
            <Icon name="refresh" size={11} />
            <span>Đặt lại</span>
          </button>
        )}
      </div>

      {/* 1. NGÀY ĐI LÀM */}
      <div>
        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8 }}>
          📅 Ngày đi làm
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {[
            { value: 'all', label: 'Tất cả các ngày' },
            { value: 'today', label: '🔥 Hôm nay' },
            { value: 'tomorrow', label: '⚡ Ngày mai' },
            { value: 'weekend', label: '🎉 Cuối tuần (T7, CN)' }
          ].map((item) => {
            const active = filters.date === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => update('date', item.value)}
                style={{
                  textAlign: 'left',
                  padding: '7px 12px',
                  borderRadius: 8,
                  fontSize: 12.5,
                  fontWeight: active ? 700 : 500,
                  background: active ? '#f0fdfa' : '#ffffff',
                  color: active ? 'var(--brand, #0f766e)' : '#334155',
                  border: active ? '1.5px solid var(--brand, #0f766e)' : '1px solid #e2e8f0',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <span>{item.label}</span>
                {active && <span style={{ fontSize: 13, fontWeight: 800 }}>✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. KHUNG CA LÀM VIỆC */}
      <div>
        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8 }}>
          ⏰ Khung ca làm
        </label>
        <select
          value={filters.shiftSlot || 'all'}
          onChange={(e) => update('shiftSlot', e.target.value)}
          style={{
            width: '100%',
            padding: '8px 10px',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            fontSize: 12.5,
            color: '#334155',
            outline: 'none'
          }}
        >
          <option value="all">Tất cả ca làm</option>
          <option value="morning">Ca Sáng (06:00 – 12:00)</option>
          <option value="afternoon">Ca Chiều (12:00 – 17:00)</option>
          <option value="evening">Ca Tối (17:00 – 22:00)</option>
          <option value="night">Ca Đêm (22:00 – 06:00)</option>
        </select>
      </div>

      {/* 3. MỨC THÙ LAO */}
      <div>
        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8 }}>
          💰 Thù lao / ca
        </label>
        <select
          value={filters.payRange || 'all'}
          onChange={(e) => update('payRange', e.target.value)}
          style={{
            width: '100%',
            padding: '8px 10px',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            fontSize: 12.5,
            color: '#334155',
            outline: 'none'
          }}
        >
          <option value="all">Tất cả mức lương</option>
          <option value="under_200">Dưới 200.000đ</option>
          <option value="200_300">200.000đ – 300.000đ</option>
          <option value="300_400">300.000đ – 400.000đ</option>
          <option value="above_400">Trên 400.000đ / ca</option>
        </select>
      </div>

      {/* 4. BÁN KÍNH KHOẢNG CÁCH */}
      <div>
        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8 }}>
          📍 Bán kính khoảng cách
        </label>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { value: 100, label: 'Tất cả' },
            { value: 3, label: '≤ 3 km' },
            { value: 5, label: '≤ 5 km' },
            { value: 10, label: '≤ 10 km' },
            { value: 20, label: '≤ 20 km' }
          ].map((item) => {
            const active = filters.maxDistance === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => update('maxDistance', item.value)}
                style={{
                  padding: '5px 10px',
                  borderRadius: 16,
                  fontSize: 12,
                  fontWeight: active ? 700 : 500,
                  background: active ? 'var(--brand, #0f766e)' : '#ffffff',
                  color: active ? '#ffffff' : '#334155',
                  border: active ? '1px solid var(--brand, #0f766e)' : '1px solid #cbd5e1',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. TIÊU CHÍ ƯU TIÊN & AN TOÀN */}
      <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 14 }}>
        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 10 }}>
          🛡️ Ưu tiên & Uy tín
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer', color: '#1e293b' }}>
            <input
              type="checkbox"
              checked={filters.urgentOnly}
              onChange={(e) => update('urgentOnly', e.target.checked)}
              style={{ width: 16, height: 16, accentColor: '#e11d48' }}
            />
            <span>⚡ <b>Cần tuyển gấp</b></span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer', color: '#1e293b' }}>
            <input
              type="checkbox"
              checked={filters.repGioiOnly}
              onChange={(e) => update('repGioiOnly', e.target.checked)}
              style={{ width: 16, height: 16, accentColor: '#0f766e' }}
            />
            <span>🌟 <b>NTD mức Giỏi</b> (≥ 70đ)</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer', color: '#1e293b' }}>
            <input
              type="checkbox"
              checked={filters.verifiedOnly}
              onChange={(e) => update('verifiedOnly', e.target.checked)}
              style={{ width: 16, height: 16, accentColor: '#0f766e' }}
            />
            <span>🛡️ <b>Đã duyệt CCCD</b></span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer', color: '#1e293b' }}>
            <input
              type="checkbox"
              checked={filters.onTimePayOnly}
              onChange={(e) => update('onTimePayOnly', e.target.checked)}
              style={{ width: 16, height: 16, accentColor: '#0f766e' }}
            />
            <span>💰 <b>Trả công đúng hạn</b></span>
          </label>
        </div>
      </div>

      {/* Box cam kết */}
      <div
        style={{
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: 10,
          padding: '10px 12px',
          display: 'flex',
          gap: 8,
          alignItems: 'flex-start'
        }}
      >
        <span style={{ fontSize: 16, color: '#15803d' }}>🛡️</span>
        <div style={{ fontSize: 11.5, color: '#166534', lineHeight: 1.4 }}>
          <b>Việc làm an toàn:</b> Hệ thống kiểm duyệt CCCD và đảm bảo trả lương đúng hạn.
        </div>
      </div>
    </aside>
  );
}
