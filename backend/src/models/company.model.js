const { pool } = require('../config/db');

class CompanyModel {
  // ==================== COMPANY CRUD ====================

  // Get all companies (superuser only)
  static async findAll(filters = {}) {
    let query = `
      SELECT 
        c.*,
        u.name as owner_name,
        u.email as owner_email,
        (SELECT COUNT(*) FROM stores WHERE company_id = c.id) as store_count,
        (SELECT COUNT(*) FROM user_company_roles WHERE company_id = c.id) as member_count
      FROM companies c
      LEFT JOIN users u ON c.owner_id = u.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    // Filter by is_active
    if (filters.is_active !== undefined) {
      query += ` AND c.is_active = $${paramIndex}`;
      params.push(filters.is_active);
      paramIndex++;
    }

    // Search by name or slug
    if (filters.search) {
      const searchTerm = `%${filters.search}%`;
      query += ` AND (c.name ILIKE $${paramIndex} OR c.slug ILIKE $${paramIndex + 1})`;
      params.push(searchTerm, searchTerm);
      paramIndex += 2;
    }

    // Order by created_at DESC
    query += ` ORDER BY c.created_at DESC`;

    // Pagination
    const page = parseInt(filters.page) || 1;
    const limit = parseInt(filters.limit) || 20;
    const offset = (page - 1) * limit;

    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Get total count
    let countQuery = `SELECT COUNT(*) as total FROM companies WHERE 1=1`;
    const countParams = [];
    let countParamIndex = 1;

    if (filters.is_active !== undefined) {
      countQuery += ` AND is_active = $${countParamIndex}`;
      countParams.push(filters.is_active);
      countParamIndex++;
    }

    if (filters.search) {
      const searchTerm = `%${filters.search}%`;
      countQuery += ` AND (name ILIKE $${countParamIndex} OR slug ILIKE $${countParamIndex + 1})`;
      countParams.push(searchTerm, searchTerm);
      countParamIndex += 2;
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = countResult.rows[0].total;

    return {
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  // Get company by ID
  static async findById(id) {
    const query = `
      SELECT 
        c.*,
        u.name as owner_name,
        u.email as owner_email,
        (SELECT COUNT(*) FROM stores WHERE company_id = c.id) as store_count,
        (SELECT COUNT(*) FROM user_company_roles WHERE company_id = c.id) as member_count
      FROM companies c
      LEFT JOIN users u ON c.owner_id = u.id
      WHERE c.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // Get companies by owner (for owner login)
  static async findByOwnerId(owner_id) {
    const query = `
      SELECT 
        c.*,
        (SELECT COUNT(*) FROM stores WHERE company_id = c.id) as store_count,
        (SELECT COUNT(*) FROM user_company_roles WHERE company_id = c.id) as member_count
      FROM companies c
      WHERE c.owner_id = $1 AND c.is_active = true
      ORDER BY c.created_at DESC
    `;
    const result = await pool.query(query, [owner_id]);
    return result.rows;
  }

  // Get companies for user (by user role in company)
  static async findByUserId(user_id) {
    const query = `
      SELECT DISTINCT
        c.*,
        ucr.role_name as user_role,
        u.name as owner_name,
        (SELECT COUNT(*) FROM stores WHERE company_id = c.id) as store_count
      FROM companies c
      INNER JOIN user_company_roles ucr ON c.id = ucr.company_id
      LEFT JOIN users u ON c.owner_id = u.id
      WHERE ucr.user_id = $1 AND c.is_active = true
      ORDER BY c.created_at DESC
    `;
    const result = await pool.query(query, [user_id]);
    return result.rows;
  }

  // Create company
  static async create(data) {
    const query = `
      INSERT INTO companies (name, slug, description, logo_url, phone, email, address, city, province, postal_code, country, website, owner_id, is_active)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *
    `;
    const params = [
      data.name,
      data.slug || data.name.toLowerCase().replace(/\s+/g, '-'),
      data.description,
      data.logo_url,
      data.phone,
      data.email,
      data.address,
      data.city,
      data.province,
      data.postal_code,
      data.country,
      data.website,
      data.owner_id,
      data.is_active !== false // Default true
    ];
    const result = await pool.query(query, params);
    return result.rows[0];
  }

  // Update company
  static async update(id, data) {
    const updates = [];
    const params = [id];
    let paramIndex = 2;

    if (data.name) {
      updates.push(`name = $${paramIndex}`);
      params.push(data.name);
      paramIndex++;
    }
    if (data.slug) {
      updates.push(`slug = $${paramIndex}`);
      params.push(data.slug);
      paramIndex++;
    }
    if (data.description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      params.push(data.description);
      paramIndex++;
    }
    if (data.logo_url !== undefined) {
      updates.push(`logo_url = $${paramIndex}`);
      params.push(data.logo_url);
      paramIndex++;
    }
    if (data.phone !== undefined) {
      updates.push(`phone = $${paramIndex}`);
      params.push(data.phone);
      paramIndex++;
    }
    if (data.email !== undefined) {
      updates.push(`email = $${paramIndex}`);
      params.push(data.email);
      paramIndex++;
    }
    if (data.address !== undefined) {
      updates.push(`address = $${paramIndex}`);
      params.push(data.address);
      paramIndex++;
    }
    if (data.city !== undefined) {
      updates.push(`city = $${paramIndex}`);
      params.push(data.city);
      paramIndex++;
    }
    if (data.province !== undefined) {
      updates.push(`province = $${paramIndex}`);
      params.push(data.province);
      paramIndex++;
    }
    if (data.postal_code !== undefined) {
      updates.push(`postal_code = $${paramIndex}`);
      params.push(data.postal_code);
      paramIndex++;
    }
    if (data.country !== undefined) {
      updates.push(`country = $${paramIndex}`);
      params.push(data.country);
      paramIndex++;
    }
    if (data.website !== undefined) {
      updates.push(`website = $${paramIndex}`);
      params.push(data.website);
      paramIndex++;
    }
    if (data.is_active !== undefined) {
      updates.push(`is_active = $${paramIndex}`);
      params.push(data.is_active);
      paramIndex++;
    }

    if (updates.length === 0) return null;

    const query = `
      UPDATE companies 
      SET ${updates.join(', ')}
      WHERE id = $1
      RETURNING *
    `;
    const result = await pool.query(query, params);
    return result.rows[0];
  }

  // Delete company
  static async delete(id) {
    const query = `DELETE FROM companies WHERE id = $1 RETURNING id`;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // ==================== USER COMPANY ROLES ====================

  // Add user to company with role
  static async addUserToCompany(user_id, company_id, role_name, assigned_by = null) {
    const query = `
      INSERT INTO user_company_roles (user_id, company_id, role_name, assigned_by)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (user_id, company_id) 
      DO UPDATE SET role_name = $3, updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;
    const result = await pool.query(query, [user_id, company_id, role_name, assigned_by]);
    return result.rows[0];
  }

  // Get user role in company
  static async getUserRoleInCompany(user_id, company_id) {
    const query = `
      SELECT * FROM user_company_roles 
      WHERE user_id = $1 AND company_id = $2
    `;
    const result = await pool.query(query, [user_id, company_id]);
    return result.rows[0];
  }

  // Get all members of company
  static async getCompanyMembers(company_id, filters = {}) {
    let query = `
      SELECT 
        ucr.*,
        u.email,
        u.name as user_name,
        u.phone,
        u.created_at as user_created_at
      FROM user_company_roles ucr
      INNER JOIN users u ON ucr.user_id = u.id
      WHERE ucr.company_id = $1
    `;
    const params = [company_id];
    let paramIndex = 2;

    if (filters.role_name) {
      query += ` AND ucr.role_name = $${paramIndex}`;
      params.push(filters.role_name);
      paramIndex++;
    }

    query += ` ORDER BY ucr.created_at DESC`;

    const result = await pool.query(query, params);
    return result.rows;
  }

  // Remove user from company
  static async removeUserFromCompany(user_id, company_id) {
    const query = `DELETE FROM user_company_roles WHERE user_id = $1 AND company_id = $2 RETURNING id`;
    const result = await pool.query(query, [user_id, company_id]);
    return result.rows[0];
  }
}

module.exports = CompanyModel;
