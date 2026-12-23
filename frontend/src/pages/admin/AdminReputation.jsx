import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import ReputationBadge from '../../components/ReputationBadge';

export default function AdminReputation() {
  const { notify } = useAuth();
  const [appeals, setAppeals] = useState([]);
  const [rules, setRules] = useState([]);
  const [stats, setStats] = useState({});
  const [busy, setBusy] = useState(true);
  const [activeTab, setActiveTab] = useState('appeals');

  // Appeal Action Modal
  const [processingAppeal, setProcessingAppeal] = useState(null);
  const [appealAction, setAppealAction] = useState('accepted'); // 'accepted' | 'rejected'
  const [appealNote, setAppealNote] = useState('');
  const [appealSubmitting, setAppealSubmitting] = useState(false);

  // Edit Rule Modal
  const [editingRule, setEditingRule] = useState(null);
  const [ruleDelta, setRuleDelta] = useState(0);
  const [ruleName, setRuleName] = useState('');
  const [ruleSubmitting, setRuleSubmitting] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const [appealsRes, rulesRes, overviewRes] = await Promise.all([
        api('/admin/reputation/appeals'),
        api('/admin/reputation/rules'),
        api('/admin/overview')
      ]);
      setAppeals(appealsRes.appeals || []);
      setRules(rulesRes.rules || []);
      setStats(overviewRes.stats || {});
    } catch (e) {
      notify?.(e.message || 'Lỗi khi tải dữ liệu uy tín.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const openAppeals = appeals.filter((a) => a.status === 'open');

  const handleOpenAppealModal = (appeal, action) => {
    setProcessingAppeal(appeal);
    setAppealAction(action);
    setAppealNote(
      action === 'accepted'
        ? 'Chấp thuận kháng nghị. Hoàn tác trừ điểm theo quy định.'
        : 'Bác bỏ kháng nghị do không đủ chứng cứ giải trình hợp lệ.'
    );
  };

  const handleSubmitAppeal = async () => {
    if (!processingAppeal) return;
    setAppealSubmitting(true);
    try {
      const res = await api(`/admin/reputation/appeals/${processingAppeal.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: appealAction,
          adminNote: appealNote
        })
      });
      notify(res.message || 'Đã xử lý kháng nghị thành công!');
      setProcessingAppeal(null);
      await load();
    } catch (e) {
      notify(e.message || 'Lỗi khi xử lý kháng nghị.');
    } finally {
      setAppealSubmitting(false);
    }
  };

  const handleOpenEditRule = (rule) => {
    setEditingRule(rule);
    setRuleDelta(rule.delta);
    setRuleName(rule.name);
  };

  const handleSaveRule = async () => {
    if (!editingRule) return;
    setRuleSubmitting(true);
    try {
      await api(`/admin/reputation/rules/${editingRule.code}/${editingRule.tier}`, {
        method: 'PATCH',
        body: JSON.stringify({
          delta: Number(ruleDelta),
          name: ruleName
        })
      });
      notify('Đã cập nhật quy tắc uy tín thành công!');
      setEditingRule(null);
      await load();
    } catch (e) {
      notify(e.message || 'Lỗi khi cập nhật quy tắc.');
    } finally {
      setRuleSubmitting(false);
    }
  };

  return (
    <div>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small" style={{ color: '#0f766e' }}>QUẢN TRỊ VIÊN · HỆ THỐNG ĐIỂM UY TÍN VIỆCGẦN</div>
          <h1>Quản lý Điểm uy tín, Kháng nghị & Quy chế</h1>
          <p>
            Theo dõi thang điểm uy tín 0–100, tiếp nhận và giải quyết kháng nghị trừ điểm, giám sát quy chế vận hành và duy trì môi trường làm việc công bằng, minh bạch.
          </p>
        </div>
      </div>

      {/* Thẻ thống kê uy tín */}
      <div className="statGrid" style={{ marginTop: 18, marginBottom: 20 }}>
        <div className="stat" style={{ borderLeft: '4px solid #ef4444', background: openAppeals.length > 0 ? '#fff1f2' : '#fff' }}>
          <span>Kháng nghị chờ duyệt</span>
          <b style={{ color: openAppeals.length > 0 ? '#b91c1c' : '#0f766e' }}>{openAppeals.length}</b>
          <small>{appeals.length} tổng số kháng nghị</small>
        </div>
        <div className="stat" style={{ borderLeft: '4px solid #10b981' }}>
          <span>Thành viên Giỏi (≥ 70đ)</span>
          <b style={{ color: '#059669' }}>{stats.gioi_users ?? 0}</b>
          <small>Ưu tiên nhận ca & đăng tin</small>
        </div>
        <div className="stat" style={{ borderLeft: '4px solid #f59e0b' }}>
          <span>Thành viên Yếu (&lt; 30đ)</span>
          <b style={{ color: '#d97706' }}>{stats.yeu_users ?? 0}</b>
          <small>Giới hạn 1 tin / 3 đơn</small>
        </div>
        <div className="stat" style={{ borderLeft: '4px solid #3b82f6' }}>
          <span>Bộ quy tắc chuẩn</span>
          <b style={{ color: '#2563eb' }}>{rules.length || 17}</b>
          <small>Quy tắc vận hành tiêu chuẩn</small>
        </div>
      </div>

      {/* Tabs */}
      <div className="adminTabs" style={{ marginBottom: 18 }}>
        <button
          type="button"
          className={activeTab === 'appeals' ? 'selected' : ''}
          onClick={() => setActiveTab('appeals')}
        >
          ⚖️ Kháng nghị trừ điểm ({openAppeals.length})
        </button>
        <button
          type="button"
          className={activeTab === 'rules' ? 'selected' : ''}
          onClick={() => setActiveTab('rules')}
        >
          📜 Bảng quy tắc & Điểm số ({rules.length})
        </button>
        <button
          type="button"
          className={activeTab === 'specs' ? 'selected' : ''}
          onClick={() => setActiveTab('specs')}
        >
          📘 Quy chế vận hành & Tính điểm uy tín
        </button>
      </div>

      {/* TAB 1: KHÁNG NGHỊ ĐIỂM UY TÍN */}
      {activeTab === 'appeals' && (
        <div className="panel" style={{ padding: '8px 20px', borderRadius: 14 }}>
          {busy ? (
            <div className="emptyState" style={{ padding: '40px 0' }}>
              <div className="loadingBar" />
              <p>Đang tải danh sách kháng nghị...</p>
            </div>
          ) : appeals.length === 0 ? (
            <div className="emptyState" style={{ padding: '48px 12px' }}>
              <span style={{ fontSize: 36 }}>🛡️</span>
              <b style={{ marginTop: 8, fontSize: 16 }}>Hiện không có kháng nghị nào.</b>
              <p style={{ color: 'var(--muted)', marginTop: 4 }}>
                Người dùng chưa gửi yêu cầu khiếu nại về các biến động trừ điểm uy tín.
              </p>
            </div>
          ) : (
            appeals.map((a) => {
              const isOpen = a.status === 'open';
              const isAccepted = a.status === 'accepted';

              return (
                <div
                  key={a.id}
                  style={{
                    padding: '18px 0',
                    borderBottom: '1px solid #f1f5f9',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            padding: '3px 10px',
                            borderRadius: 20,
                            background: isOpen ? '#fef3c7' : isAccepted ? '#f0fdf4' : '#f8fafc',
                            color: isOpen ? '#92400e' : isAccepted ? '#166534' : '#64748b',
                            border: `1px solid ${isOpen ? '#fde68a' : isAccepted ? '#bbf7d0' : '#cbd5e1'}`
                          }}
                        >
                          {isOpen ? '🟡 Đang chờ xem xét' : isAccepted ? '🟢 Đã chấp thuận (Hoàn trả điểm)' : '⚪ Đã bác bỏ'}
                        </span>

                        <span style={{ fontSize: 12, color: '#64748b' }}>
                          Đơn kháng nghị #{a.id} · Gửi lúc {new Date(a.created_at).toLocaleString('vi-VN')}
                        </span>
                      </div>

                      <h3 style={{ fontSize: 16, margin: '8px 0 2px 0', color: '#0f172a' }}>
                        Kháng nghị sự kiện trừ điểm: <b>{a.rule_code}</b> ({a.delta} điểm)
                      </h3>
                      <div style={{ fontSize: 13, color: '#475569' }}>
                        Lý do phạt ban đầu: <i>"{a.event_reason || 'Vi phạm chính sách'}"</i> (Điểm: {a.score_before} ➔ {a.score_after})
                      </div>
                    </div>

                    {isOpen && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="primaryBtn"
                          style={{ background: '#059669', borderColor: '#059669', fontSize: 12, padding: '6px 12px' }}
                          onClick={() => handleOpenAppealModal(a, 'accepted')}
                        >
                          ✅ Chấp thuận & Hoàn điểm
                        </button>
                        <button
                          type="button"
                          className="outlineBtn"
                          style={{ fontSize: 12, padding: '6px 12px', color: '#b91c1c', borderColor: '#fca5a5' }}
                          onClick={() => handleOpenAppealModal(a, 'rejected')}
                        >
                          ❌ Bác bỏ
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Thông tin người khiếu nại */}
                  <div style={{ fontSize: 13, color: '#334155', background: '#f8fafc', padding: '10px 14px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 6 }}>
                      <div><b>Người gửi:</b> <span style={{ fontWeight: 600 }}>{a.user_name}</span> ({a.user_email})</div>
                      <div><b>Vai trò:</b> {a.user_role === 'worker' ? 'Người lao động' : 'Nhà tuyển dụng'}</div>
                    </div>

                    <div style={{ marginTop: 6, lineHeight: 1.5 }}>
                      <b>Giải trình của người dùng:</b>
                      <p style={{ margin: '4px 0 0', color: '#0f172a', whiteSpace: 'pre-line' }}>{a.reason}</p>
                    </div>

                    {a.evidence_url && (
                      <div style={{ marginTop: 8 }}>
                        <a
                          href={a.evidence_url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#0f766e', fontWeight: 600, textDecoration: 'none' }}
                        >
                          🔗 Bằng chứng đính kèm ↗
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Phản hồi của Admin nếu đã xử lý */}
                  {!isOpen && (
                    <div style={{
                      background: isAccepted ? '#f0fdf4' : '#fef2f2',
                      border: `1px solid ${isAccepted ? '#bbf7d0' : '#fecaca'}`,
                      borderRadius: 8,
                      padding: '8px 12px',
                      fontSize: 13,
                      color: isAccepted ? '#166534' : '#991b1b'
                    }}>
                      <b>Phán quyết Admin:</b> {a.admin_note || (isAccepted ? 'Đã chấp thuận hoàn trả điểm.' : 'Bác bỏ kháng nghị.')}
                      {a.resolved_at && <span style={{ marginLeft: 8, fontSize: 11, color: '#64748b' }}>({new Date(a.resolved_at).toLocaleString('vi-VN')})</span>}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: QUY TẮC UY TÍN (RULES) */}
      {activeTab === 'rules' && (
        <div className="panel" style={{ padding: '16px 20px', borderRadius: 14 }}>
          <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: 16, margin: 0 }}>Danh mục Quy tắc điểm uy tín ({rules.length} quy tắc)</h3>
              <p style={{ fontSize: 13, color: '#64748b', margin: '4px 0 0' }}>
                Hệ thống chuẩn hoá từ BR-REP-01 đến BR-REP-17 theo Đặc tả Nghiệp vụ ViệcGần.
              </p>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>Mã quy tắc</th>
                  <th style={{ padding: '10px 12px' }}>Mức độ (Tier)</th>
                  <th style={{ padding: '10px 12px' }}>Tên quy tắc</th>
                  <th style={{ padding: '10px 12px' }}>Đối tượng</th>
                  <th style={{ padding: '10px 12px', textAlign: 'center' }}>Điểm (Delta)</th>
                  <th style={{ padding: '10px 12px' }}>Giới hạn cộng</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r) => {
                  const isPositive = Number(r.delta) > 0;
                  return (
                    <tr key={`${r.code}-${r.tier}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f766e' }}>{r.code}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: 12,
                          background: '#f1f5f9',
                          fontSize: 11,
                          fontWeight: 600,
                          color: '#475569'
                        }}>
                          {r.tier}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <b>{r.name}</b>
                        {r.description && <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{r.description}</div>}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        {r.target_role === 'worker' ? '👷 NLĐ' : r.target_role === 'employer' ? '🏢 NTD' : '🌐 Cả hai'}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 800, color: isPositive ? '#16a34a' : '#dc2626' }}>
                        {isPositive ? `+${r.delta}` : r.delta}
                      </td>
                      <td style={{ padding: '10px 12px', fontSize: 12, color: '#64748b' }}>
                        {r.daily_cap ? `Tối đa ${r.daily_cap}đ/ngày` : 'Không giới hạn'}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                        <button
                          type="button"
                          className="miniBtn"
                          onClick={() => handleOpenEditRule(r)}
                        >
                          ✏️ Sửa
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: TÀI LIỆU QUY CHẾ VẬN HÀNH */}
      {activeTab === 'specs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Banner giới thiệu tổng quan */}
          <div
            style={{
              background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)',
              border: '1px solid #bbf7d0',
              borderRadius: 14,
              padding: '18px 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16
            }}
          >
            <div style={{ maxWidth: 720 }}>
              <h2 style={{ fontSize: 18, color: '#166534', margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>🎯</span> Mục tiêu & Nguyên tắc cốt lõi của Hệ thống Điểm uy tín
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: '#14532d', lineHeight: 1.6 }}>
                Hệ thống điểm uy tín ViệcGần vận hành theo thang chuẩn <b>0 – 100 điểm</b>, là thước đo đo lường mức độ trách nhiệm và tin cậy giữa Người lao động và Nhà tuyển dụng.
                Mọi tài khoản sau khi được Ban Quản trị xác thực Căn cước công dân (CCCD) sẽ được cấp ngay <b>80 điểm khởi đầu</b> (đạt Hạng Giỏi).
                Nguyên tắc vận hành: <b>"Làm tốt được cộng thưởng – Vi phạm bị xử phạt – Bị trừ nhầm được quyền kháng nghị hoàn điểm"</b>.
              </p>
            </div>
            <div style={{ background: '#fff', border: '1px solid #86efac', borderRadius: 12, padding: '12px 18px', textAlign: 'center', minWidth: 150 }}>
              <div style={{ fontSize: 12, color: '#15803d', fontWeight: 600 }}>Điểm xác thực khởi đầu</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: '#16a34a' }}>80 / 100</div>
              <div style={{ fontSize: 11, color: '#64748b' }}>Được cấp sau khi duyệt CCCD</div>
            </div>
          </div>

          {/* 3 Hạng mức thành viên & Quyền lợi */}
          <div className="panel" style={{ padding: '20px 22px', borderRadius: 14 }}>
            <h3 style={{ fontSize: 16, color: '#0f766e', display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 14px 0' }}>
              <span>🏅</span> 1. Thang điểm & 3 Hạng mức Thành viên
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
              {/* Hạng Giỏi */}
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 800, color: '#166534' }}>🟢 Hạng Giỏi (70 – 100 điểm)</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 12, background: '#dcfce7', color: '#15803d' }}>
                    Ưu tiên cao nhất
                  </span>
                </div>
                <p style={{ fontSize: 13, color: '#166534', margin: '0 0 8px 0', lineHeight: 1.5 }}>
                  Thành viên uy tín cao, hoàn thành tốt các ca làm việc và không có vi phạm nghiêm trọng.
                </p>
                <ul style={{ fontSize: 12.5, color: '#14532d', margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
                  <li><b>Người lao động:</b> Ưu tiên hiển thị đầu danh sách ứng viên, nộp không giới hạn đơn ứng tuyển cùng lúc.</li>
                  <li><b>Nhà tuyển dụng:</b> Tin tuyển dụng gắn nhãn tin cậy, ưu tiên lên top tìm kiếm, đăng tin không giới hạn.</li>
                </ul>
              </div>

              {/* Hạng Khá */}
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 800, color: '#b45309' }}>🟡 Hạng Khá (30 – 69 điểm)</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 12, background: '#fef3c7', color: '#b45309' }}>
                    Cần chú ý
                  </span>
                </div>
                <p style={{ fontSize: 13, color: '#92400e', margin: '0 0 8px 0', lineHeight: 1.5 }}>
                  Tài khoản đã có lần hủy ca hoặc bị phản ánh vi phạm, bị giới hạn một phần quyền hạn.
                </p>
                <ul style={{ fontSize: 12.5, color: '#78350f', margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
                  <li><b>Người lao động:</b> Cho phép ứng tuyển tối đa <b>3 đơn cùng lúc</b>. Cần hoàn thành ca tốt để tích lũy lại điểm.</li>
                  <li><b>Nhà tuyển dụng:</b> Đăng tối đa <b>3 tin tuyển dụng</b> cùng lúc.</li>
                </ul>
              </div>

              {/* Hạng Yếu */}
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 800, color: '#dc2626' }}>🔴 Hạng Yếu (0 – 29 điểm)</span>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 12, background: '#fee2e2', color: '#b91c1c' }}>
                    Cảnh báo vi phạm
                  </span>
                </div>
                <p style={{ fontSize: 13, color: '#b91c1c', margin: '0 0 8px 0', lineHeight: 1.5 }}>
                  Tài khoản có tỷ lệ bùng ca cao hoặc vi phạm thỏa thuận công việc nhiều lần.
                </p>
                <ul style={{ fontSize: 12.5, color: '#7f1d1d', margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
                  <li><b>Hạn chế nghiêm ngặt:</b> Chỉ được phép ứng tuyển <b>1 việc duy nhất</b> hoặc đăng <b>1 tin duy nhất</b>.</li>
                  <li>Nếu tái diễn bùng ca: Hệ thống sẽ <b>tạm khóa ứng tuyển 7 ngày</b>.</li>
                </ul>
              </div>
            </div>

            <div style={{ marginTop: 12, padding: '8px 14px', background: '#f8fafc', borderRadius: 8, fontSize: 12.5, color: '#64748b', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>💡</span> <b>Lưu ý nhãn "Thành viên mới":</b> Thành viên mới hoàn thành dưới 3 ca làm việc sẽ được gắn nhãn hỗ trợ để đối tác an tâm làm quen và trao cơ hội làm việc.
            </div>
          </div>

          {/* Cơ chế Thưởng & Phạt rõ ràng */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
            {/* Cột Thưởng Điểm */}
            <div className="panel" style={{ padding: '18px 20px', borderRadius: 14 }}>
              <h3 style={{ fontSize: 16, color: '#16a34a', display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 12px 0' }}>
                <span>⭐</span> 2. Cơ chế Thưởng điểm (Làm việc trách nhiệm)
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <b style={{ color: '#15803d', fontSize: 13.5 }}>Hoàn thành ca làm việc đúng hẹn</b>
                    <div style={{ fontSize: 12, color: '#166534' }}>Đi làm đầy đủ, đúng giờ và hoàn thành công việc được giao</div>
                  </div>
                  <span style={{ fontSize: 15, fontWeight: 800, color: '#15803d', whiteSpace: 'nowrap' }}>+2 điểm</span>
                </div>

                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <b style={{ color: '#15803d', fontSize: 13.5 }}>Nhận đánh giá tích cực 5 sao</b>
                    <div style={{ fontSize: 12, color: '#166534' }}>Đối tác hài lòng về thái độ và chất lượng phục vụ</div>
                  </div>
                  <span style={{ fontSize: 15, fontWeight: 800, color: '#15803d', whiteSpace: 'nowrap' }}>+1 điểm</span>
                </div>

                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <b style={{ color: '#15803d', fontSize: 13.5 }}>Xác thực CCCD thành công</b>
                    <div style={{ fontSize: 12, color: '#166534' }}>Được Admin duyệt định danh tài khoản chính chủ</div>
                  </div>
                  <span style={{ fontSize: 15, fontWeight: 800, color: '#15803d', whiteSpace: 'nowrap' }}>Cấp 80 điểm</span>
                </div>
              </div>

              <div style={{ marginTop: 12, padding: 10, background: '#f8fafc', borderRadius: 8, fontSize: 12, color: '#475569', lineHeight: 1.5 }}>
                <b>🛡️ Quy định chống cày điểm ảo:</b>
                <div style={{ marginTop: 2 }}>• Mỗi ngày chỉ được cộng tối đa <b>+4 điểm</b>, mỗi tuần tối đa <b>+10 điểm</b>.</div>
                <div>• Làm việc cùng 1 người/cơ sở: Tối đa 3 ca trong vòng 30 ngày được tính điểm thưởng.</div>
              </div>
            </div>

            {/* Cột Phạt Hủy Ca theo thời gian */}
            <div className="panel" style={{ padding: '18px 20px', borderRadius: 14 }}>
              <h3 style={{ fontSize: 16, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 12px 0' }}>
                <span>⏱️</span> 3. Quy tắc Trừ điểm khi Hủy ca (Theo mốc giờ)
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <b style={{ color: '#334155', fontSize: 13.5 }}>Báo hủy trước ca từ 24 giờ trở lên</b>
                    <div style={{ fontSize: 12, color: '#64748b' }}>Hủy ca văn minh, có trách nhiệm để đối tác kịp tìm người thay thế</div>
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#0f766e', whiteSpace: 'nowrap' }}>0 điểm (Miễn phạt)</span>
                </div>

                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <b style={{ color: '#b45309', fontSize: 13.5 }}>Báo hủy trước ca 4 – 24 giờ</b>
                    <div style={{ fontSize: 12, color: '#92400e' }}>Hủy ca gấp, gây khó khăn cho kế hoạch của đối tác</div>
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 800, color: '#b45309', whiteSpace: 'nowrap' }}>Trừ 5 điểm</span>
                </div>

                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <b style={{ color: '#b91c1c', fontSize: 13.5 }}>Báo hủy trước ca dưới 4 giờ</b>
                    <div style={{ fontSize: 12, color: '#7f1d1d' }}>Hủy ca sát giờ làm việc, ảnh hưởng trực tiếp đến vận hành</div>
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 800, color: '#dc2626', whiteSpace: 'nowrap' }}>Trừ 10 điểm</span>
                </div>

                <div style={{ background: '#450a0a', border: '1px solid #7f1d1d', borderRadius: 8, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#fff' }}>
                  <div>
                    <b style={{ color: '#fecaca', fontSize: 13.5 }}>Bùng ca không đến & không báo trước</b>
                    <div style={{ fontSize: 12, color: '#fca5a5' }}>Lần 1 trừ 15 điểm · Tái phạm trừ 25 điểm + Tạm khóa 7 ngày</div>
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 800, color: '#f87171', whiteSpace: 'nowrap' }}>Trừ 15 – 25 điểm</span>
                </div>
              </div>
            </div>
          </div>

          {/* Chế tài Vi phạm Khác & Quy chế khiếu nại */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
            {/* Chế tài cụ thể cho 2 bên */}
            <div className="panel" style={{ padding: '18px 20px', borderRadius: 14 }}>
              <h3 style={{ fontSize: 16, color: '#b91c1c', display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 12px 0' }}>
                <span>⚖️</span> 4. Chế tài Xử phạt Vi phạm Hợp tác
              </h3>
              <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.6 }}>
                <b style={{ color: '#0f766e', display: 'block', marginBottom: 4 }}>🏢 Đối với Nhà tuyển dụng vi phạm:</b>
                <ul style={{ margin: '0 0 10px 0', paddingLeft: 18, fontSize: 12.5 }}>
                  <li><b>Bùng tiền công / Trả thiếu tiền:</b> Phạt <b>trừ 30 điểm</b> (Admin can thiệp xử lý ngay).</li>
                  <li><b>Bắt đặt cọc / Thu tiền môi giới trái phép:</b> Phạt <b>trừ 30 điểm</b>.</li>
                  <li><b>Tự ý hủy ca sát giờ sau khi đã nhận người:</b> Phạt <b>trừ 15 điểm</b>.</li>
                  <li><b>Chậm thanh toán tiền công quá 24h:</b> Phạt <b>trừ 10 điểm</b>.</li>
                  <li><b>Mô tả việc sai lệch thực tế:</b> Phạt <b>trừ 10 điểm</b>.</li>
                  <li><b>Báo vắng mặt sai sự thật cho NLĐ:</b> Phạt <b>trừ 10 điểm</b> (đồng thời trả lại +2 điểm cho NLĐ).</li>
                </ul>

                <b style={{ color: '#0369a1', display: 'block', marginBottom: 4 }}>👷 Đối với Người lao động vi phạm:</b>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5 }}>
                  <li><b>Đến muộn, thái độ thiếu hợp tác:</b> Phạt <b>trừ 10 điểm</b>.</li>
                  <li><b>Tự ý bỏ về giữa ca / Làm hư hại tài sản:</b> Phạt <b>trừ 25 điểm</b>.</li>
                  <li><b>Gian lận, mạo danh thông tin người khác:</b> Phạt <b>trừ 50 điểm</b>.</li>
                </ul>
              </div>
            </div>

            {/* Quy trình Khiếu nại, Kháng nghị & Tự động hóa */}
            <div className="panel" style={{ padding: '18px 20px', borderRadius: 14 }}>
              <h3 style={{ fontSize: 16, color: '#0f766e', display: 'flex', alignItems: 'center', gap: 8, margin: '0 0 12px 0' }}>
                <span>🤖</span> 5. Khiếu nại, Kháng nghị & Vận hành Tự động (24/7)
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12.5, color: '#334155', lineHeight: 1.5 }}>
                <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <b style={{ color: '#0f766e' }}>🚩 Khiếu nại gắn liền ca làm việc:</b>
                  <div>Chỉ NLĐ và NTD đã làm việc cùng nhau trong ca đó mới có quyền khiếu nại nhau, kèm ảnh chụp bằng chứng rõ ràng. Hệ thống tuyệt đối không cho phép khiếu nại tùy tiện bên ngoài.</div>
                </div>

                <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <b style={{ color: '#0f766e' }}>📝 Quyền kháng nghị trong vòng 7 ngày:</b>
                  <div>Khi bị trừ điểm do sự cố khách quan (có lý do chính đáng hoặc bị đối tác báo oan), người dùng có 7 ngày để gửi kháng nghị. Khi Admin duyệt chấp thuận, hệ thống sẽ <b>tự động hoàn trả đúng số điểm đã mất</b>. Lịch sử điểm uy tín được ghi vết minh bạch, không ai tự ý sửa xóa được.</div>
                </div>

                <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <b style={{ color: '#0f766e' }}>⏰ Tự động đóng tin hết hạn thời gian thực:</b>
                  <div>Đến giờ làm việc mà tin tuyển dụng chưa đủ người hoặc không có ai ứng tuyển, hệ thống sẽ tự động khóa tin ngay lập tức.</div>
                </div>

                <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <b style={{ color: '#0f766e' }}>⏳ Tự hoàn thành ca sau 48h & Đánh giá bí mật:</b>
                  <div>Nếu NTD quên bấm xác nhận sau khi ca làm kết thúc, sau 48h hệ thống tự chốt hoàn thành (+2 điểm cho NLĐ, trừ nhẹ -3 điểm NTD). Đánh giá giữa hai bên là đánh giá bí mật 2 chiều, chỉ hiển thị sau khi cả 2 đã đánh giá để đảm bảo trung thực.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XỬ LÝ KHÁNG NGHỊ */}
      {processingAppeal && (
        <div className="overlay" onClick={() => setProcessingAppeal(null)}>
          <div
            className="modal"
            style={{ maxWidth: 500, width: '100%', padding: '24px 28px', borderRadius: 16 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>
              <h3 style={{ fontSize: 18, margin: 0, color: '#0f172a' }}>
                {appealAction === 'accepted' ? '✅ Chấp thuận kháng nghị' : '❌ Bác bỏ kháng nghị'} #{processingAppeal.id}
              </h3>
              <button
                type="button"
                onClick={() => setProcessingAppeal(null)}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: '50%', width: 28, height: 28, cursor: 'pointer', fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: 13, color: '#475569', marginBottom: 14, background: '#f8fafc', padding: 12, borderRadius: 8 }}>
              <div><b>Người kháng nghị:</b> {processingAppeal.user_name}</div>
              <div><b>Biến động bị trừ:</b> {processingAppeal.rule_code} ({processingAppeal.delta} điểm)</div>
              <div style={{ marginTop: 4 }}><b>Lý do giải trình:</b> {processingAppeal.reason}</div>
            </div>

            {appealAction === 'accepted' && (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: 12, color: '#166534' }}>
                Khi chấp thuận, hệ thống sẽ thực hiện hàm <b>reputation_reverse()</b>, tạo một dòng sổ cái hoàn lại <b>{Math.abs(Number(processingAppeal.delta))} điểm</b> cho người dùng.
              </div>
            )}

            <div style={{ marginBottom: 18 }}>
              <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6, color: '#334155' }}>
                Ghi chú giải quyết của Quản trị viên:
              </label>
              <textarea
                rows={3}
                value={appealNote}
                onChange={(e) => setAppealNote(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13, boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="outlineBtn" onClick={() => setProcessingAppeal(null)} disabled={appealSubmitting}>
                Hủy
              </button>
              <button
                className="primaryBtn"
                style={{ background: appealAction === 'accepted' ? '#059669' : '#dc2626' }}
                onClick={handleSubmitAppeal}
                disabled={appealSubmitting}
              >
                {appealSubmitting ? 'Đang xử lý...' : appealAction === 'accepted' ? 'Xác nhận chấp thuận' : 'Xác nhận bác bỏ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL SỬA QUY TẮC UY TÍN */}
      {editingRule && (
        <div className="overlay" onClick={() => setEditingRule(null)}>
          <div
            className="modal"
            style={{ maxWidth: 460, width: '100%', padding: '24px 28px', borderRadius: 16 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid #f1f5f9', paddingBottom: 8 }}>
              <h3 style={{ fontSize: 18, margin: 0 }}>
                Điều chỉnh quy tắc {editingRule.code} ({editingRule.tier})
              </h3>
              <button
                type="button"
                onClick={() => setEditingRule(null)}
                style={{ border: 'none', background: '#f1f5f9', borderRadius: '50%', width: 28, height: 28, cursor: 'pointer', fontWeight: 700 }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>Tên quy tắc:</label>
              <input
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
              />
            </div>

            <div style={{ marginBottom: 18 }}>
              <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>Điểm số biến động (Delta):</label>
              <input
                type="number"
                step="0.5"
                value={ruleDelta}
                onChange={(e) => setRuleDelta(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
              />
              <small style={{ color: '#64748b', marginTop: 4, display: 'block' }}>
                Dương (+) là cộng điểm, Âm (-) là trừ điểm phạt.
              </small>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="outlineBtn" onClick={() => setEditingRule(null)} disabled={ruleSubmitting}>
                Hủy
              </button>
              <button className="primaryBtn" onClick={handleSaveRule} disabled={ruleSubmitting}>
                {ruleSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
