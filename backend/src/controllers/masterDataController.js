import { pool } from '../config/db.js';

// ==========================================
// 1. QUẢN LÝ DANH MỤC LOẠI VIỆC (CATEGORIES)
// ==========================================
export async function getCategories(req, res, next) {
  try {
    const result = await pool.query('SELECT * FROM categories ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

export async function addCategory(req, res, next) {
  try {
    const { name } = req.body;
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ message: 'Tên loại hình công việc không được để trống.' });
    }

    const result = await pool.query(
      'INSERT INTO categories (name) VALUES ($1) RETURNING *',
      [cleanName]
    );
    res.status(201).json({ category: result.rows[0], message: 'Thêm loại việc thành công.' });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ message: 'Loại việc này đã tồn tại trong hệ thống.' });
    }
    next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const { name } = req.body;
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ message: 'Tên loại việc không được để trống.' });
    }

    const result = await pool.query(
      'UPDATE categories SET name = $1 WHERE id = $2 RETURNING *',
      [cleanName, id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy loại việc này.' });
    }

    res.json({ category: result.rows[0], message: 'Cập nhật loại việc thành công.' });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ message: 'Tên loại việc này đã bị trùng.' });
    }
    next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM categories WHERE id = $1 RETURNING *', [id]);

    if (!result.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy loại việc để xóa.' });
    }

    res.json({ category: result.rows[0], message: 'Đã xóa loại việc thành công.' });
  } catch (err) {
    next(err);
  }
}

// ==========================================
// 2. QUẢN LÝ KHU VỰC HOẠT ĐỘNG (LOCATIONS)
// ==========================================
export async function getLocations(req, res, next) {
  try {
    const result = await pool.query('SELECT * FROM locations ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

export async function addLocation(req, res, next) {
  try {
    const { name } = req.body;
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ message: 'Tên khu vực không được để trống.' });
    }

    const result = await pool.query(
      'INSERT INTO locations (name) VALUES ($1) RETURNING *',
      [cleanName]
    );
    res.status(201).json({ location: result.rows[0], message: 'Thêm khu vực thành công.' });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ message: 'Khu vực này đã tồn tại trong hệ thống.' });
    }
    next(err);
  }
}

export async function updateLocation(req, res, next) {
  try {
    const { id } = req.params;
    const { name } = req.body;
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ message: 'Tên khu vực không được để trống.' });
    }

    const result = await pool.query(
      'UPDATE locations SET name = $1 WHERE id = $2 RETURNING *',
      [cleanName, id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy khu vực này.' });
    }

    res.json({ location: result.rows[0], message: 'Cập nhật khu vực thành công.' });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ message: 'Tên khu vực này đã bị trùng.' });
    }
    next(err);
  }
}

export async function deleteLocation(req, res, next) {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM locations WHERE id = $1 RETURNING *', [id]);

    if (!result.rowCount) {
      return res.status(404).json({ message: 'Không tìm thấy khu vực để xóa.' });
    }

    res.json({ location: result.rows[0], message: 'Đã xóa khu vực thành công.' });
  } catch (err) {
    next(err);
  }
}
