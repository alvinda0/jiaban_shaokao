const { pool } = require('../config/db');

class VoucherModel {
  static async findAll(storeId = null) {
    let sql = `
      SELECT v.*, p.name AS bundle_product_name, s.name AS store_name
      FROM vouchers v
      LEFT JOIN products p ON v.bundle_product_id = p.id
      LEFT JOIN stores s ON v.store_id = s.id
    `;
    const params = [];
    
    if (storeId) {
      sql += ' WHERE (v.store_id = $1 OR v.store_id IS NULL)';
      params.push(storeId);
    }
    
    sql += ' ORDER BY v.created_at DESC';
    
    const result = await pool.query(sql, params);
    
    // Load categories and products for each voucher
    for (const voucher of result.rows) {
      if (voucher.scope_type === 'category') {
        const catResult = await pool.query(
          `SELECT c.id, c.name FROM voucher_categories vc
           JOIN categories c ON vc.category_id = c.id
           WHERE vc.voucher_id = $1`,
          [voucher.id]
        );
        voucher.categories = catResult.rows;
      } else if (voucher.scope_type === 'item') {
        const prodResult = await pool.query(
          `SELECT p.id, p.name FROM voucher_items vi
           JOIN products p ON vi.product_id = p.id
           WHERE vi.voucher_id = $1`,
          [voucher.id]
        );
        voucher.products = prodResult.rows;
      }
    }
    
    return result.rows;
  }

  static async findById(id) {
    const result = await pool.query(
      `SELECT v.*, p.name AS bundle_product_name, s.name AS store_name
       FROM vouchers v
       LEFT JOIN products p ON v.bundle_product_id = p.id
       LEFT JOIN stores s ON v.store_id = s.id
       WHERE v.id = $1`,
      [id]
    );
    
    if (!result.rows[0]) return null;
    
    const voucher = result.rows[0];
    
    // Get associated categories if applicable
    if (voucher.scope_type === 'category') {
      const catResult = await pool.query(
        `SELECT c.id, c.name FROM voucher_categories vc
         JOIN categories c ON vc.category_id = c.id
         WHERE vc.voucher_id = $1`,
        [id]
      );
      voucher.categories = catResult.rows;
    }
    
    // Get associated products if applicable
    if (voucher.scope_type === 'item') {
      const prodResult = await pool.query(
        `SELECT p.id, p.name FROM voucher_items vi
         JOIN products p ON vi.product_id = p.id
         WHERE vi.voucher_id = $1`,
        [id]
      );
      voucher.products = prodResult.rows;
    }
    
    return voucher;
  }

  static async findByCode(code) {
    const result = await pool.query(
      `SELECT v.*, p.name AS bundle_product_name, p.price AS bundle_product_price
       FROM vouchers v
       LEFT JOIN products p ON v.bundle_product_id = p.id
       WHERE v.code = $1`,
      [code]
    );
    
    if (!result.rows[0]) return null;
    
    const voucher = result.rows[0];
    
    // Get associated categories if applicable
    if (voucher.scope_type === 'category') {
      const catResult = await pool.query(
        `SELECT c.id, c.name FROM voucher_categories vc
         JOIN categories c ON vc.category_id = c.id
         WHERE vc.voucher_id = $1`,
        [voucher.id]
      );
      voucher.categories = catResult.rows;
    }
    
    // Get associated products if applicable
    if (voucher.scope_type === 'item') {
      const prodResult = await pool.query(
        `SELECT p.id, p.name FROM voucher_items vi
         JOIN products p ON vi.product_id = p.id
         WHERE vi.voucher_id = $1`,
        [voucher.id]
      );
      voucher.products = prodResult.rows;
    }
    
    return voucher;
  }

  static async create(data) {
    const {
      store_id, code, name, description, type,
      discount_type, discount_value,
      bundle_product_id, bundle_qty, bundle_price,
      min_purchase, max_discount,
      usage_limit, usage_per_user,
      valid_from, valid_until, is_active,
      scope_type = 'general',
      category_ids = [],
      product_ids = []
    } = data;

    const result = await pool.query(
      `INSERT INTO vouchers (
        store_id, code, name, description, type,
        discount_type, discount_value,
        bundle_product_id, bundle_qty, bundle_price,
        min_purchase, max_discount,
        usage_limit, usage_per_user,
        valid_from, valid_until, is_active,
        scope_type
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18) RETURNING *`,
      [
        store_id || null, code, name, description || null, type,
        discount_type || null, discount_value || null,
        bundle_product_id || null, bundle_qty || null, bundle_price || null,
        min_purchase || 0, max_discount || null,
        usage_limit || null, usage_per_user || null,
        valid_from, valid_until, is_active !== undefined ? is_active : true,
        scope_type
      ]
    );
    
    const voucherId = result.rows[0].id;
    
    // Add category associations
    if (scope_type === 'category' && category_ids.length > 0) {
      for (const catId of category_ids) {
        await pool.query(
          `INSERT INTO voucher_categories (voucher_id, category_id) VALUES ($1, $2)`,
          [voucherId, catId]
        );
      }
    }
    
    // Add product associations
    if (scope_type === 'item' && product_ids.length > 0) {
      for (const prodId of product_ids) {
        await pool.query(
          `INSERT INTO voucher_items (voucher_id, product_id) VALUES ($1, $2)`,
          [voucherId, prodId]
        );
      }
    }
    
    return { insertId: voucherId, ...result.rows[0] };
  }

  static async update(id, data) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    const fieldMap = {
      store_id: 'store_id',
      code: 'code',
      name: 'name',
      description: 'description',
      type: 'type',
      discount_type: 'discount_type',
      discount_value: 'discount_value',
      bundle_product_id: 'bundle_product_id',
      bundle_qty: 'bundle_qty',
      bundle_price: 'bundle_price',
      min_purchase: 'min_purchase',
      max_discount: 'max_discount',
      usage_limit: 'usage_limit',
      usage_per_user: 'usage_per_user',
      valid_from: 'valid_from',
      valid_until: 'valid_until',
      is_active: 'is_active',
      scope_type: 'scope_type'
    };

    Object.keys(fieldMap).forEach(key => {
      if (data[key] !== undefined) {
        fields.push(`${fieldMap[key]} = $${paramIndex++}`);
        values.push(data[key]);
      }
    });

    if (fields.length === 0) return null;

    values.push(id);
    const result = await pool.query(
      `UPDATE vouchers SET ${fields.join(', ')} WHERE id = $${paramIndex}`,
      values
    );
    
    // Update category associations
    if (data.category_ids !== undefined) {
      await pool.query('DELETE FROM voucher_categories WHERE voucher_id = $1', [id]);
      
      if (data.category_ids.length > 0) {
        for (const catId of data.category_ids) {
          await pool.query(
            `INSERT INTO voucher_categories (voucher_id, category_id) VALUES ($1, $2)`,
            [id, catId]
          );
        }
      }
    }
    
    // Update product associations
    if (data.product_ids !== undefined) {
      await pool.query('DELETE FROM voucher_items WHERE voucher_id = $1', [id]);
      
      if (data.product_ids.length > 0) {
        for (const prodId of data.product_ids) {
          await pool.query(
            `INSERT INTO voucher_items (voucher_id, product_id) VALUES ($1, $2)`,
            [id, prodId]
          );
        }
      }
    }
    
    return result;
  }

  static async delete(id) {
    const result = await pool.query('DELETE FROM vouchers WHERE id = $1', [id]);
    return result;
  }

  static async incrementUsage(id) {
    const result = await pool.query(
      'UPDATE vouchers SET usage_count = usage_count + 1 WHERE id = $1',
      [id]
    );
    return result;
  }

  static async getUserUsageCount(voucherId, userId) {
    if (!userId) return 0;
    
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM voucher_usage WHERE voucher_id = $1 AND user_id = $2',
      [voucherId, userId]
    );
    return result.rows[0].count;
  }

  static async recordUsage(voucherId, userId = null, orderId = null) {
    const result = await pool.query(
      'INSERT INTO voucher_usage (voucher_id, user_id, order_id) VALUES ($1, $2, $3) RETURNING *',
      [voucherId, userId, orderId]
    );
    return result.rows[0];
  }

  // Get categories for a voucher
  static async getCategoriesForVoucher(voucherId) {
    const result = await pool.query(
      `SELECT c.id, c.name FROM voucher_categories vc
       JOIN categories c ON vc.category_id = c.id
       WHERE vc.voucher_id = $1`,
      [voucherId]
    );
    return result.rows;
  }

  // Get products for a voucher
  static async getProductsForVoucher(voucherId) {
    const result = await pool.query(
      `SELECT p.id, p.name FROM voucher_items vi
       JOIN products p ON vi.product_id = p.id
       WHERE vi.voucher_id = $1`,
      [voucherId]
    );
    return result.rows;
  }

  // Check if cart items are eligible for a category-scoped voucher
  static async isItemEligibleForVoucher(voucherId, productId, categoryId) {
    const voucher = await this.findById(voucherId);
    
    if (!voucher) return false;
    if (voucher.scope_type === 'general') return true;
    
    if (voucher.scope_type === 'category' && categoryId) {
      const result = await pool.query(
        'SELECT 1 FROM voucher_categories WHERE voucher_id = $1 AND category_id = $2',
        [voucherId, categoryId]
      );
      return result.rows.length > 0;
    }
    
    if (voucher.scope_type === 'item' && productId) {
      const result = await pool.query(
        'SELECT 1 FROM voucher_items WHERE voucher_id = $1 AND product_id = $2',
        [voucherId, productId]
      );
      return result.rows.length > 0;
    }
    
    return false;
  }
}

module.exports = VoucherModel;
