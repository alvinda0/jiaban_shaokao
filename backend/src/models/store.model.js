const { pool } = require('../config/db');

class StoreModel {
  /**
   * Find all stores with company info
   */
  static async findAll() {
    const result = await pool.query(
      `SELECT s.id, s.name, s.address, s.phone, s.is_active, s.created_at, s.updated_at, s.timezone,
              COALESCE(c.logo_url, s.logo_url) as logo_url,
              s.company_id,
              c.name as company_name
       FROM stores s
       LEFT JOIN companies c ON s.company_id = c.id
       ORDER BY s.created_at DESC`
    );
    return result.rows;
  }

  /**
   * Find store by ID with company info
   */
  static async findById(id) {
    const result = await pool.query(
      `SELECT s.id, s.name, s.address, s.phone, s.is_active, s.created_at, s.updated_at, s.timezone,
              COALESCE(c.logo_url, s.logo_url) as logo_url,
              s.company_id,
              c.name as company_name
       FROM stores s
       LEFT JOIN companies c ON s.company_id = c.id
       WHERE s.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Find active stores only with company info
   */
  static async findActive() {
    const result = await pool.query(
      `SELECT s.id, s.name, s.address, s.phone, s.is_active, s.created_at, s.updated_at, s.timezone,
              COALESCE(c.logo_url, s.logo_url) as logo_url,
              s.company_id,
              c.name as company_name
       FROM stores s
       LEFT JOIN companies c ON s.company_id = c.id
       WHERE s.is_active = true
       ORDER BY s.name`
    );
    return result.rows;
  }

  /**
   * Create new store
   */
  static async create({ name, address, phone, company_id }) {
    const result = await pool.query(
      'INSERT INTO stores (name, address, phone, company_id) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, address || null, phone || null, company_id || null]
    );
    return result.rows[0];
  }

  /**
   * Update store
   */
  static async update(id, { name, address, phone, is_active }) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    if (name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(name);
    }
    if (address !== undefined) {
      fields.push(`address = $${paramIndex++}`);
      values.push(address);
    }
    if (phone !== undefined) {
      fields.push(`phone = $${paramIndex++}`);
      values.push(phone);
    }
    if (is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(is_active);
    }

    if (fields.length === 0) return null;

    values.push(id);
    const result = await pool.query(
      `UPDATE stores SET ${fields.join(', ')} WHERE id = $${paramIndex}`,
      values
    );
    return result;
  }

  /**
   * Delete store
   */
  static async delete(id) {
    const result = await pool.query('DELETE FROM stores WHERE id = $1', [id]);
    return result;
  }
}

module.exports = StoreModel;
