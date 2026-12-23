import React from 'react';
import Icon from './Icon';

export const DEFAULT_FILTERS = {
  query: '',
  area: 'Tất cả khu vực',
  type: 'Tất cả loại việc',
  date: 'all', // all, today, tomorrow, weekend
  shiftSlot: 'all', // all, morning, afternoon, evening, night
  payRange: 'all', // all, under_200, 200_300, 300_400, above_400
  maxDistance: 100, // 100 (tất cả), 3, 5, 10, 20
  urgentOnly: false,
  verifiedOnly: false,
  repGioiOnly: false,
  onTimePayOnly: false,
  sortBy: 'nearest' // nearest, pay_desc, urgent, newest
};

export const countActiveFilters = (filters) => {
  let count = 0;
  if (filters.area && filters.area !== 'Tất cả khu vực') count++;
  if (filters.type && filters.type !== 'Tất cả loại việc') count++;
  if (filters.date && filters.date !== 'all') count++;
  if (filters.shiftSlot && filters.shiftSlot !== 'all') count++;
  if (filters.payRange && filters.payRange !== 'all') count++;
  if (filters.maxDistance && filters.maxDistance !== 100) count++;
  if (filters.urgentOnly) count++;
  if (filters.verifiedOnly) count++;
  if (filters.repGioiOnly) count++;
  if (filters.onTimePayOnly) count++;
  return count;
};

export const applyJobFilters = (jobs, filters) => {
  if (!Array.isArray(jobs)) return [];

  return jobs
    .filter((j) => {
      // 1. Từ khóa
      if (filters.query && filters.query.trim()) {
        const q = filters.query.toLowerCase().trim();
        const inTitle = (j.title || '').toLowerCase().includes(q);
        const inCompany = (j.company || '').toLowerCase().includes(q);
        const inLocation = (j.location || '').toLowerCase().includes(q);
        const inDesc = (j.desc || j.description || '').toLowerCase().includes(q);
        if (!inTitle && !inCompany && !inLocation && !inDesc) return false;
      }

      // 2. Khu vực
      if (filters.area && filters.area !== 'Tất cả khu vực') {
        if (!(j.location || '').toLowerCase().includes(filters.area.toLowerCase())) return false;
      }

      // 3. Loại việc
      if (filters.type && filters.type !== 'Tất cả loại việc') {
        const t = (j.type || j.job_type || '').toLowerCase();
        if (t !== filters.type.toLowerCase()) return false;
      }

      // 4. Ngày đi làm
      if (filters.date && filters.date !== 'all') {
        let workDate = null;
        if (j.shiftStartAt || j.shift_start_at) {
          const d = new Date(j.shiftStartAt || j.shift_start_at);
          if (!isNaN(d.getTime())) workDate = d;
        }
        if (!workDate) {
          const m = String(j.shift || '').match(/\((\d{1,2})[-/](\d{1,2})\)/);
          if (m) {
            const now = new Date();
            workDate = new Date(now.getFullYear(), parseInt(m[2], 10) - 1, parseInt(m[1], 10));
          }
        }
        if (!workDate) workDate = new Date();

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const jobDay = new Date(workDate.getFullYear(), workDate.getMonth(), workDate.getDate());
        const diffDays = Math.round((jobDay - today) / (1000 * 60 * 60 * 24));
        const dayOfWeek = workDate.getDay();

        if (filters.date === 'today' && diffDays !== 0) return false;
        if (filters.date === 'tomorrow' && diffDays !== 1) return false;
        if (filters.date === 'weekend' && dayOfWeek !== 0 && dayOfWeek !== 6) return false;
      }

      // 5. Khung ca làm việc
      if (filters.shiftSlot && filters.shiftSlot !== 'all') {
        let startHour = null;
        if (j.shiftStartAt || j.shift_start_at) {
          const d = new Date(j.shiftStartAt || j.shift_start_at);
          if (!isNaN(d.getTime())) startHour = d.getHours();
        }
        if (startHour === null) {
          const match = String(j.shift || '').match(/(\d{1,2}):(\d{2})/);
          if (match) startHour = parseInt(match[1], 10);
        }

        if (startHour !== null) {
          if (filters.shiftSlot === 'morning' && (startHour < 5 || startHour >= 12)) return false;
          if (filters.shiftSlot === 'afternoon' && (startHour < 12 || startHour >= 17)) return false;
          if (filters.shiftSlot === 'evening' && (startHour < 17 || startHour >= 22)) return false;
          if (filters.shiftSlot === 'night' && (startHour >= 5 && startHour < 22)) return false;
        }
      }

      // 6. Mức thù lao
      if (filters.payRange && filters.payRange !== 'all') {
        const pay = Number(j.pay || 0);
        if (filters.payRange === 'under_200' && pay >= 200000) return false;
        if (filters.payRange === '200_300' && (pay < 200000 || pay > 300000)) return false;
        if (filters.payRange === '300_400' && (pay < 300001 || pay > 400000)) return false;
        if (filters.payRange === 'above_400' && pay <= 400000) return false;
      }

      // 7. Khoảng cách
      if (filters.maxDistance && filters.maxDistance !== 100) {
        if (Number(j.distance || 0) > filters.maxDistance) return false;
      }

      // 8. Tiêu chí ưu tiên & Uy tín
      if (filters.urgentOnly && !j.urgent) return false;
      if (filters.verifiedOnly && !j.verified && !j.employer_verified) return false;
      if (filters.repGioiOnly && (j.employerReputationLevel || j.employer_reputation_level) !== 'gioi') return false;
      if (filters.onTimePayOnly) {
        const rate = j.employerOnTimePayRate ?? j.employer_on_time_pay_rate;
        if (rate === null || rate === undefined || Number(rate) < 95) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (filters.sortBy === 'nearest') {
        return (Number(a.distance) || 999) - (Number(b.distance) || 999);
      }
      if (filters.sortBy === 'pay_desc') {
        return (Number(b.pay) || 0) - (Number(a.pay) || 0);
      }
      if (filters.sortBy === 'urgent') {
        return (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0);
      }
      if (filters.sortBy === 'newest') {
        return (b.id || 0) - (a.id || 0);
      }
      return 0;
    });
};

export default function AdvancedJobFilter({
  filters,
  setFilters,
  categories = [],
  locations = [],
  totalResults = 0,
  isOpen,
  setIsOpen,
  onReset
}) {
  const activeCount = countActiveFilters(filters);

  const update = (key, val) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
  };

  const handleReset = () => {
    if (onReset) {
      onReset();
    } else {
      setFilters(DEFAULT_FILTERS);
    }
  };

  return (
    <div style={{ margin: '14px 0 18px' }}>
      {/* THANH ĐIỀU KHIỂN BẬT / TẮT BỘ LỌC NÂNG CAO */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            padding: '8px 16px',
            borderRadius: 10,
            background: isOpen ? '#0f766e' : '#ffffff',
            color: isOpen ? '#ffffff' : '#0f766e',
            border: '1.5px solid #0f766e',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
            boxShadow: isOpen ? '0 3px 10px rgba(15, 118, 110, 0.25)' : 'none',
            transition: 'all 0.18s ease'
          }}
        >
          <Icon name="sliders" size={15} />
          <span>{isOpen ? 'Thu gọn bộ lọc nâng cao' : '⚡ Mở bộ lọc nâng cao'}</span>
          {activeCount > 0 && (
            <span
              style={{
                background: isOpen ? '#ffffff' : '#0f766e',
                color: isOpen ? '#0f766e' : '#ffffff',
                borderRadius: 12,
                padding: '2px 8px',
                fontSize: 11,
                fontWeight: 800,
                marginLeft: 4
              }}
            >
              {activeCount}
            </span>
          )}
        </button>

        {/* Nút đặt lại nhanh nếu có bộ lọc */}
        {activeCount > 0 && (
          <button
            type="button"
            onClick={handleReset}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 12px',
              borderRadius: 8,
              background: '#f1f5f9',
              color: '#64748b',
              border: '1px solid #cbd5e1',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <Icon name="refresh" size={13} />
            <span>Xóa lọc ({activeCount})</span>
          </button>
        )}
      </div>

      {/* BẢNG LỌC NÂNG CAO CHI TIẾT (KHI MỞ) */}
      {isOpen && (
        <div
          style={{
            marginTop: 12,
            padding: '18px 20px',
            background: '#ffffff',
            borderRadius: 14,
            border: '1px solid #cbd5e1',
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            animation: 'fadeIn 0.2s ease-out'
          }}
        >
          {/* HÀNG 1: NGÀY ĐI LÀM */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>📅</span> NGÀY ĐI LÀM:
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[
                { value: 'all', label: 'Tất cả ngày' },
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
                      padding: '6px 14px',
                      borderRadius: 20,
                      fontSize: 12.5,
                      fontWeight: active ? 700 : 500,
                      background: active ? '#0f766e' : '#f8fafc',
                      color: active ? '#ffffff' : '#334155',
                      border: active ? '1px solid #0f766e' : '1px solid #e2e8f0',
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

          {/* HÀNG 2: KHUNG CA LÀM VIỆC */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>⏰</span> KHUNG CA LÀM:
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[
                { value: 'all', label: 'Tất cả ca' },
                { value: 'morning', label: 'Ca Sáng (06:00 – 12:00)' },
                { value: 'afternoon', label: 'Ca Chiều (12:00 – 17:00)' },
                { value: 'evening', label: 'Ca Tối (17:00 – 22:00)' },
                { value: 'night', label: 'Ca Đêm (22:00 – 06:00)' }
              ].map((item) => {
                const active = filters.shiftSlot === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => update('shiftSlot', item.value)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 20,
                      fontSize: 12.5,
                      fontWeight: active ? 700 : 500,
                      background: active ? '#0f766e' : '#f8fafc',
                      color: active ? '#ffffff' : '#334155',
                      border: active ? '1px solid #0f766e' : '1px solid #e2e8f0',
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

          {/* HÀNG 3: MỨC THÙ LAO (LƯƠNG / CA) */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>💰</span> MỨC THÙ LAO / CA:
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[
                { value: 'all', label: 'Tất cả mức lương' },
                { value: 'under_200', label: '< 200.000đ' },
                { value: '200_300', label: '200k – 300.000đ' },
                { value: '300_400', label: '300k – 400.000đ' },
                { value: 'above_400', label: '> 400.000đ / ca' }
              ].map((item) => {
                const active = filters.payRange === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => update('payRange', item.value)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 20,
                      fontSize: 12.5,
                      fontWeight: active ? 700 : 500,
                      background: active ? '#0f766e' : '#f8fafc',
                      color: active ? '#ffffff' : '#334155',
                      border: active ? '1px solid #0f766e' : '1px solid #e2e8f0',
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

          {/* HÀNG 4: BÁN KÍNH KHOẢNG CÁCH */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>📍</span> BÁN KÍNH KHOẢNG CÁCH:
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[
                { value: 100, label: 'Tất cả khoảng cách' },
                { value: 3, label: '≤ 3 km (Đi bộ / Xe đạp)' },
                { value: 5, label: '≤ 5 km (Dưới 10 phút xe máy)' },
                { value: 10, label: '≤ 10 km (Nội thành)' },
                { value: 20, label: '≤ 20 km (Mở rộng)' }
              ].map((item) => {
                const active = filters.maxDistance === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => update('maxDistance', item.value)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 20,
                      fontSize: 12.5,
                      fontWeight: active ? 700 : 500,
                      background: active ? '#0f766e' : '#f8fafc',
                      color: active ? '#ffffff' : '#334155',
                      border: active ? '1px solid #0f766e' : '1px solid #e2e8f0',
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

          {/* HÀNG 5: TIÊU CHÍ ƯU TIÊN & UY TÍN (CHECKBOX) */}
          <div style={{ paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>🛡️</span> TIÊU CHÍ ƯU TIÊN & AN TOÀN:
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', color: '#1e293b' }}>
                <input
                  type="checkbox"
                  checked={filters.urgentOnly}
                  onChange={(e) => update('urgentOnly', e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: '#e11d48' }}
                />
                <span>⚡ <b>Cần tuyển gấp</b> (Đi làm liền)</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', color: '#1e293b' }}>
                <input
                  type="checkbox"
                  checked={filters.repGioiOnly}
                  onChange={(e) => update('repGioiOnly', e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: '#0f766e' }}
                />
                <span>🌟 <b>NTD mức Giỏi</b> (Uy tín ≥ 70 điểm)</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', color: '#1e293b' }}>
                <input
                  type="checkbox"
                  checked={filters.verifiedOnly}
                  onChange={(e) => update('verifiedOnly', e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: '#0f766e' }}
                />
                <span>🛡️ <b>Đã duyệt CCCD</b> & Áo có cổ</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', color: '#1e293b' }}>
                <input
                  type="checkbox"
                  checked={filters.onTimePayOnly}
                  onChange={(e) => update('onTimePayOnly', e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: '#0f766e' }}
                />
                <span>💰 <b>Trả lương đúng hạn</b> (100%)</span>
              </label>
            </div>
          </div>

          {/* FOOTER BẢNG LỌC: BỘ ĐẾM KẾT QUẢ & NÚT ĐÓNG */}
          <div
            style={{
              paddingTop: 12,
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10
            }}
          >
            <div style={{ fontSize: 13, color: '#334155' }}>
              🎯 Tìm thấy <b>{totalResults}</b> việc làm phù hợp
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {activeCount > 0 && (
                <button
                  type="button"
                  className="outlineBtn"
                  onClick={handleReset}
                  style={{ padding: '6px 14px', fontSize: 12 }}
                >
                  Đặt lại mặc định
                </button>
              )}
              <button
                type="button"
                className="primaryBtn"
                onClick={() => setIsOpen(false)}
                style={{ padding: '6px 16px', fontSize: 12 }}
              >
                Áp dụng bộ lọc ✓
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
