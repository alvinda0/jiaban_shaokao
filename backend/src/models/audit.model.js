const db = require('../config/db');

class AuditLog {
  /**
   * Simpan audit log ke database
   * @param {Object} data - Data audit log
   * @returns {Promise<Object>} - Audit log yang baru dibuat
   */
  static async create(data) {
    const {
      userId,
      username,
      userRole,
      action,
      resourceType,
      resourceId,
      endpoint,
      ipAddress,
      userAgent,
      deviceType,
      oldData,
      newData,
      changes,
      statusCode,
      errorMessage,
    } = data;

    try {
      const result = await db.pool.query(
        `INSERT INTO audit_logs (
          user_id, username, user_role, action, resource_type, 
          resource_id, endpoint, ip_address, user_agent, device_type,
          old_data, new_data, changes, status_code, error_message
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
        ) RETURNING *`,
        [
          userId || null,
          username || null,
          userRole || null,
          action,
          resourceType,
          resourceId || null,
          endpoint,
          ipAddress,
          userAgent,
          deviceType,
          oldData ? JSON.stringify(oldData) : null,
          newData ? JSON.stringify(newData) : null,
          changes ? JSON.stringify(changes) : null,
          statusCode,
          errorMessage || null,
        ]
      );

      return result.rows[0];
    } catch (error) {
      console.error('Error creating audit log:', error);
      // Jangan throw error agar tidak mengganggu operasi utama
      return null;
    }
  }

  /**
   * Dapatkan audit logs dengan filter
   * @param {Object} filters - Filter options
   * @returns {Promise<Array>} - Daftar audit logs
   */
  static async getAll(filters = {}) {
    const {
      userId,
      action,
      resourceType,
      ipAddress,
      username,
      limit = 100,
      offset = 0,
      sortBy = 'created_at',
      sortOrder = 'DESC',
    } = filters;

    let query = 'SELECT * FROM audit_logs WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (userId) {
      query += ` AND user_id = $${paramCount}`;
      params.push(userId);
      paramCount++;
    }

    if (username) {
      query += ` AND username = $${paramCount}`;
      params.push(username);
      paramCount++;
    }

    if (action) {
      query += ` AND action = $${paramCount}`;
      params.push(action);
      paramCount++;
    }

    if (resourceType) {
      query += ` AND resource_type = $${paramCount}`;
      params.push(resourceType);
      paramCount++;
    }

    if (ipAddress) {
      query += ` AND ip_address = $${paramCount}`;
      params.push(ipAddress);
      paramCount++;
    }

    // Sorting
    const allowedSortFields = ['created_at', 'user_id', 'action', 'resource_type'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
    const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY ${sortField} ${order} LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    try {
      const result = await db.pool.query(query, params);
      return result.rows;
    } catch (error) {
      console.error('Error getting audit logs:', error);
      return [];
    }
  }

  /**
   * Dapatkan total count audit logs
   * @param {Object} filters - Filter options
   * @returns {Promise<number>} - Total count
   */
  static async getCount(filters = {}) {
    const { userId, action, resourceType, ipAddress, username } = filters;

    let query = 'SELECT COUNT(*) as count FROM audit_logs WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (userId) {
      query += ` AND user_id = $${paramCount}`;
      params.push(userId);
      paramCount++;
    }

    if (username) {
      query += ` AND username = $${paramCount}`;
      params.push(username);
      paramCount++;
    }

    if (action) {
      query += ` AND action = $${paramCount}`;
      params.push(action);
      paramCount++;
    }

    if (resourceType) {
      query += ` AND resource_type = $${paramCount}`;
      params.push(resourceType);
      paramCount++;
    }

    if (ipAddress) {
      query += ` AND ip_address = $${paramCount}`;
      params.push(ipAddress);
      paramCount++;
    }

    try {
      const result = await db.query(query, params);
      return parseInt(result.rows[0].count, 10);
    } catch (error) {
      console.error('Error getting audit logs count:', error);
      return 0;
    }
  }

  /**
   * Dapatkan audit logs untuk user tertentu
   * @param {number} userId - User ID
   * @param {number} limit - Limit hasil
   * @param {number} offset - Offset hasil
   * @returns {Promise<Array>} - Daftar audit logs
   */
  static async getByUserId(userId, limit = 50, offset = 0) {
    return this.getAll({ userId, limit, offset });
  }

  /**
   * Dapatkan audit logs untuk resource tertentu
   * @param {string} resourceType - Resource type
   * @param {number} resourceId - Resource ID
   * @param {number} limit - Limit hasil
   * @param {number} offset - Offset hasil
   * @returns {Promise<Array>} - Daftar audit logs
   */
  static async getByResource(resourceType, resourceId, limit = 50, offset = 0) {
    let query = `
      SELECT * FROM audit_logs 
      WHERE resource_type = $1 AND resource_id = $2
      ORDER BY created_at DESC
      LIMIT $3 OFFSET $4
    `;

    try {
      const result = await db.query(query, [resourceType, resourceId, limit, offset]);
      return result.rows;
    } catch (error) {
      console.error('Error getting audit logs by resource:', error);
      return [];
    }
  }

  /**
   * Dapatkan audit logs dari IP address tertentu
   * @param {string} ipAddress - IP address
   * @param {number} limit - Limit hasil
   * @param {number} offset - Offset hasil
   * @returns {Promise<Array>} - Daftar audit logs
   */
  static async getByIpAddress(ipAddress, limit = 50, offset = 0) {
    return this.getAll({ ipAddress, limit, offset });
  }
}

module.exports = AuditLog;
