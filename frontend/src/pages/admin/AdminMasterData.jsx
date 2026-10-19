import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';

export default function AdminMasterData() {
  const { notify, loadMasterData: refreshGlobalMasterData } = useAuth();
  const [locations, setLocations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [busy, setBusy] = useState(true);

  // State Thêm / Sửa Khu vực
  const [newLocationName, setNewLocationName] = useState('');
  const [editingLocId, setEditingLocId] = useState(null);
  const [editingLocName, setEditingLocName] = useState('');

  // State Thêm / Sửa Loại việc
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCatId, setEditingCatId] = useState(null);
  const [editingCatName, setEditingCatName] = useState('');

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const [c, l] = await Promise.all([
        api('/categories'),
        api('/locations')
      ]);
      setCategories(Array.isArray(c) ? c : []);
      setLocations(Array.isArray(l) ? l : []);
    } catch (e) {
      notify?.(e.message || 'Lỗi khi tải danh mục.');
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  // CRUD Khu vực
  const handleAddLocation = async (e) => {
    e.preventDefault();
    const name = newLocationName.trim();
    if (!name) return;
    try {
      await api('/admin/locations', { method: 'POST', body: JSON.stringify({ name }) });
      setNewLocationName('');
      notify(`Đã thêm khu vực "${name}" thành công.`);
      await load();
      refreshGlobalMasterData?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUpdateLocation = async (id) => {
    const name = editingLocName.trim();
    if (!name) return;
    try {
      await api(`/admin/locations/${id}`, { method: 'PUT', body: JSON.stringify({ name }) });
      setEditingLocId(null);
      notify('Đã cập nhật tên khu vực.');
      await load();
      refreshGlobalMasterData?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteLocation = async (id, name) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa khu vực "${name}" khỏi hệ thống?`)) return;
    try {
      await api(`/admin/locations/${id}`, { method: 'DELETE' });
      notify(`Đã xóa khu vực "${name}".`);
      await load();
      refreshGlobalMasterData?.();
    } catch (err) {
      notify(err.message);
    }
  };

  // CRUD Loại việc
  const handleAddCategory = async (e) => {
    e.preventDefault();
    const name = newCategoryName.trim();
    if (!name) return;
    try {
      await api('/admin/categories', { method: 'POST', body: JSON.stringify({ name }) });
      setNewCategoryName('');
      notify(`Đã thêm loại việc "${name}" thành công.`);
      await load();
      refreshGlobalMasterData?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleUpdateCategory = async (id) => {
    const name = editingCatName.trim();
    if (!name) return;
    try {
      await api(`/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify({ name }) });
      setEditingCatId(null);
      notify('Đã cập nhật tên loại việc.');
      await load();
      refreshGlobalMasterData?.();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteCategory = async (id, name) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa loại việc "${name}" khỏi hệ thống?`)) return;
    try {
      await api(`/admin/categories/${id}`, { method: 'DELETE' });
      notify(`Đã xóa loại việc "${name}".`);
      await load();
      refreshGlobalMasterData?.();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <div>
      <div className="pageTitle">
        <div>
          <div className="eyebrow small">QUẢN TRỊ VIÊN · DANH MỤC DỮ LIỆU</div>
          <h1>Quản lý Danh mục: Khu vực & Loại việc</h1>
          <p>Dữ liệu này được hiển thị trong thanh lọc tìm kiếm và form đăng tin tuyển dụng.</p>
        </div>
      </div>

      {busy ? (
        <div className="emptyState" style={{ marginTop: 30 }}>
          <div className="loadingBar" />
          <p>Đang tải danh mục hệ thống...</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 20 }}>
          {/* Cột 1: Quản lý Khu vực (Locations) */}
          <section className="panel">
            <div className="panelHead">
              <div>
                <h2>Khu vực / Quận huyện ({locations.length})</h2>
                <p>Danh sách các quận, huyện cho phép tìm kiếm</p>
              </div>
            </div>

            <form onSubmit={handleAddLocation} style={{ display: 'flex', gap: 8, margin: '14px 0 20px' }}>
              <input
                placeholder="Nhập tên khu vực mới (VD: Tây Hồ)..."
                value={newLocationName}
                onChange={(e) => setNewLocationName(e.target.value)}
                style={{ flex: 1, padding: '8px 12px', border: '1px solid var(--line)', borderRadius: 8, fontSize: 13 }}
                required
              />
              <button className="primaryBtn" type="submit" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>
                + Thêm khu vực
              </button>
            </form>

            <div style={{ display: 'grid', gap: 8 }}>
              {locations.map((loc) => (
                <div
                  key={loc.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 8,
                    background: '#f8fafc',
                    border: '1px solid var(--line)'
                  }}
                >
                  {editingLocId === loc.id ? (
                    <div style={{ display: 'flex', gap: 6, flex: 1, marginRight: 10 }}>
                      <input
                        value={editingLocName}
                        onChange={(e) => setEditingLocName(e.target.value)}
                        style={{ flex: 1, padding: '4px 8px', borderRadius: 6, border: '1px solid #0f766e', fontSize: 13 }}
                        autoFocus
                      />
                      <button
                        className="miniBtn"
                        style={{ background: '#ecfdf5', color: '#047857' }}
                        onClick={() => handleUpdateLocation(loc.id)}
                      >
                        Lưu
                      </button>
                      <button className="miniBtn" onClick={() => setEditingLocId(null)}>Hủy</button>
                    </div>
                  ) : (
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{loc.name}</span>
                  )}

                  {editingLocId !== loc.id && (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="miniBtn"
                        onClick={() => {
                          setEditingLocId(loc.id);
                          setEditingLocName(loc.name);
                        }}
                      >
                        Sửa
                      </button>
                      <button
                        className="miniBtn dangerBtn"
                        onClick={() => handleDeleteLocation(loc.id, loc.name)}
                      >
                        Xóa
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Cột 2: Quản lý Loại việc (Categories) */}
          <section className="panel">
            <div className="panelHead">
              <div>
                <h2>Loại công việc / Ngành nghề ({categories.length})</h2>
                <p>Danh mục ngành nghề phục vụ lọc việc và đăng tin</p>
              </div>
            </div>

            <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: 8, margin: '14px 0 20px' }}>
              <input
                placeholder="Nhập loại việc mới (VD: Trợ giảng)..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                style={{ flex: 1, padding: '8px 12px', border: '1px solid var(--line)', borderRadius: 8, fontSize: 13 }}
                required
              />
              <button className="primaryBtn" type="submit" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>
                + Thêm loại việc
              </button>
            </form>

            <div style={{ display: 'grid', gap: 8 }}>
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: 8,
                    background: '#f8fafc',
                    border: '1px solid var(--line)'
                  }}
                >
                  {editingCatId === cat.id ? (
                    <div style={{ display: 'flex', gap: 6, flex: 1, marginRight: 10 }}>
                      <input
                        value={editingCatName}
                        onChange={(e) => setEditingCatName(e.target.value)}
                        style={{ flex: 1, padding: '4px 8px', borderRadius: 6, border: '1px solid #0f766e', fontSize: 13 }}
                        autoFocus
                      />
                      <button
                        className="miniBtn"
                        style={{ background: '#ecfdf5', color: '#047857' }}
                        onClick={() => handleUpdateCategory(cat.id)}
                      >
                        Lưu
                      </button>
                      <button className="miniBtn" onClick={() => setEditingCatId(null)}>Hủy</button>
                    </div>
                  ) : (
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{cat.name}</span>
                  )}

                  {editingCatId !== cat.id && (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="miniBtn"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditingCatName(cat.name);
                        }}
                      >
                        Sửa
                      </button>
                      <button
                        className="miniBtn dangerBtn"
                        onClick={() => handleDeleteCategory(cat.id, cat.name)}
                      >
                        Xóa
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
