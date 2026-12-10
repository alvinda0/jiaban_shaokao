  const { pool } = require('../config/db');

class UserModel {
  /**
   * Find user by email with role info
   */
  static async findByEmail(email) {
    const result = await pool.query(
      `SELECT u.*, r.name AS role_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.email = $1`,
      [email]
    );
    return result.rows[0] || null;
  }

  /**
   * Find user by ID with role and store info
   */
  static async findById(id) {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.store_id, u.is_active, u.created_at,
              r.id AS role_id, r.name AS role_name,
              s.name AS store_name, s.address, s.phone, s.is_active AS store_is_active, s.logo_url
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN stores s ON u.store_id = s.id
       WHERE u.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Find all stores accessible by user (for owner role with multiple stores)
   */
  static async getAccessibleStores(userId, userRole, userStoreId) {
    // Superuser dapat akses semua store
    if (userRole === 'superuser') {
      const result = await pool.query('SELECT * FROM stores WHERE is_active = true ORDER BY name');
      return result.rows;
    }

    // Owner dapat akses multiple stores via user_stores
    if (userRole === 'owner') {
      const result = await pool.query(
        `SELECT s.* FROM stores s
         JOIN user_stores us ON s.id = us.store_id
         WHERE us.user_id = $1 AND s.is_active = true
         ORDER BY s.name`,
        [userId]
      );
      return result.rows;
    }

    // Other roles (admin, captain, kitchen) hanya punya 1 store
    if (userStoreId) {
      const result = await pool.query(
        'SELECT * FROM stores WHERE id = $1 AND is_active = true',
        [userStoreId]
      );
      return result.rows;
    }

    return [];
  }

  /**
   * Check if owner has access to specific store
   */
  static async ownerHasStoreAccess(userId, storeId) {
    const result = await pool.query(
      `SELECT 1 FROM user_stores
       WHERE user_id = $1 AND store_id = $2`,
      [userId, storeId]
    );
    return result.rows.length > 0;
  }

  /**
   * Add store access for owner
   */
  static async addStoreAccess(userId, storeId) {
    const result = await pool.query(
      `INSERT INTO user_stores (user_id, store_id) VALUES ($1, $2)
       ON CONFLICT (user_id, store_id) DO NOTHING
       RETURNING *`,
      [userId, storeId]
    );
    return result.rows[0] || null;
  }

  /**
   * Remove store access for owner
   */
  static async removeStoreAccess(userId, storeId) {
    const result = await pool.query(
      'DELETE FROM user_stores WHERE user_id = $1 AND store_id = $2',
      [userId, storeId]
    );
    return result;
  }

  /**
   * Get all stores for owner
   */
  static async getOwnerStores(userId) {
    const result = await pool.query(
      `SELECT s.* FROM stores s
       JOIN user_stores us ON s.id = us.store_id
       WHERE us.user_id = $1
       ORDER BY s.name`,
      [userId]
    );
    return result.rows;
  }

  /**
   * Find all users by store ID
   */
  static async findByStoreId(storeId) {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.is_active, u.created_at,
              r.name AS role_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.store_id = $1
       ORDER BY u.created_at DESC`,
      [storeId]
    );
    return result.rows;
  }

  /**
   * Find all users for owner (from owner's assigned stores)
   */
  static async findByOwner(ownerId) {
    console.log('Fetching users for owner:', ownerId);
    
    const result = await pool.query(
      `SELECT DISTINCT u.id, u.name, u.email, u.store_id, u.is_active, u.created_at,
              r.name AS role_name,
              s.name AS store_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN stores s ON u.store_id = s.id
       WHERE u.store_id IN (
         SELECT store_id FROM user_stores WHERE user_id = $1
       )
       ORDER BY u.created_at DESC`,
      [ownerId]
    );
    
    console.log('Found users for owner:', result.rows.length, result.rows);
    return result.rows;
  }

  /**
   * Find all users (for superuser)
   */
  static async findAll() {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.store_id, u.is_active, u.created_at,
              r.name AS role_name,
              s.name AS store_name,
              STRING_AGG(DISTINCT s_owner.name, ', ' ORDER BY s_owner.name) AS owner_stores
       FROM users u
       JOIN roles r ON u.role_id = r.id
       LEFT JOIN stores s ON u.store_id = s.id
       LEFT JOIN user_stores us ON u.id = us.user_id
       LEFT JOIN stores s_owner ON us.store_id = s_owner.id
       GROUP BY u.id, u.name, u.email, u.store_id, u.is_active, u.created_at, r.name, s.name
       ORDER BY u.created_at DESC`
    );
    return result.rows;
  }

  /**
   * Create new user
   */
  static async create({ name, email, password, role_id, store_id = null }) {
    const result = await pool.query(
      'INSERT INTO users (name, email, password, role_id, store_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [name, email, password, role_id, store_id]
    );
    return result.rows[0];
  }

  /**
   * Update user
   */
  static async update(id, { name, email, password, role_id, store_id, is_active }) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    if (name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(name);
    }
    if (email !== undefined) {
      fields.push(`email = $${paramIndex++}`);
      values.push(email);
    }
    if (password !== undefined) {
      fields.push(`password = $${paramIndex++}`);
      values.push(password);
    }
    if (role_id !== undefined) {
      fields.push(`role_id = $${paramIndex++}`);
      values.push(role_id);
    }
    if (store_id !== undefined) {
      fields.push(`store_id = $${paramIndex++}`);
      values.push(store_id);
    }
    if (is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(is_active);
    }

    if (fields.length === 0) return null;

    values.push(id);
    const result = await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex}`,
      values
    );
    return result;
  }

  /**
   * Delete user
   */
  static async delete(id) {
    const result = await pool.query('DELETE FROM users WHERE id = $1', [id]);
    return result;
  }

  /**
   * Update password
   */
  static async updatePassword(id, hashedPassword) {
    const result = await pool.query(
      'UPDATE users SET password = $1 WHERE id = $2',
      [hashedPassword, id]
    );
    return result;
  }
}

module.exports = UserModel;
