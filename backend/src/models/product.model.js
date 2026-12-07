const { pool } = require('../config/db');

class ProductModel {
  // Check if product name exists in store
  static async existsByName(store_id, name, exclude_id = null) {
    let query = `SELECT id FROM products WHERE store_id = $1 AND LOWER(name) = LOWER($2)`;
    const params = [store_id, name];
    
    if (exclude_id) {
      query += ` AND id != $3`;
      params.push(exclude_id);
    }
    
    const result = await pool.query(query, params);
    return result.rows.length > 0;
  }

  // Get all products by store with pagination and filters
  static async findByStore(store_id, page = 1, limit = 10, filters = {}) {
    const offset = (page - 1) * limit;
    const { search, category_id } = filters;

    // Build WHERE clause dynamically
    let whereConditions = ['p.store_id = $1'];
    let params = [store_id];
    let paramIndex = 2;

    // Add search filter
    if (search && search.trim()) {
      whereConditions.push(`(LOWER(p.name) LIKE LOWER($${paramIndex}) OR LOWER(p.description) LIKE LOWER($${paramIndex}))`);
      params.push(`%${search.trim()}%`);
      paramIndex++;
    }

    // Add category filter
    if (category_id) {
      whereConditions.push(`p.category_id = $${paramIndex}`);
      params.push(category_id);
      paramIndex++;
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as count FROM products p WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Get paginated products
    const result = await pool.query(
      `SELECT p.*, c.name as category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       WHERE ${whereClause}
       ORDER BY c.name, p.sort_order, p.name
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );
    
    return {
      rows: result.rows,
      total: total,
    };
  }

  // Get public menu (active and available products for public display)
  static async getPublicMenu(store_id) {
    const result = await pool.query(
      `SELECT p.*, c.name as category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       WHERE p.store_id = $1 AND p.is_active = true AND p.is_available = true
       ORDER BY c.name, p.sort_order, p.name`,
      [store_id]
    );
    
    return result.rows;
  }

  // Get public menu with pagination
  static async getPublicMenuPaginated(store_id, page = 1, limit = 200, filters = {}) {
    const offset = (page - 1) * limit;
    const { search, category_id } = filters;

    // Build WHERE clause dynamically
    let whereConditions = ['p.store_id = $1', 'p.is_active = true', 'p.is_available = true'];
    let params = [store_id];
    let paramIndex = 2;

    // Add search filter
    if (search && search.trim()) {
      whereConditions.push(`(LOWER(p.name) LIKE LOWER($${paramIndex}) OR LOWER(p.description) LIKE LOWER($${paramIndex}))`);
      params.push(`%${search.trim()}%`);
      paramIndex++;
    }

    // Add category filter
    if (category_id) {
      whereConditions.push(`p.category_id = $${paramIndex}`);
      params.push(category_id);
      paramIndex++;
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as count FROM products p WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Get paginated products
    const result = await pool.query(
      `SELECT p.*, c.name as category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       WHERE ${whereClause}
       ORDER BY c.name, p.sort_order, p.name
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );
    
    return {
      rows: result.rows,
      total: total,
    };
  }

  // Get products by category
  static async findByCategory(category_id) {
    const result = await pool.query(
      `SELECT * FROM products WHERE category_id = $1 ORDER BY sort_order, name`,
      [category_id]
    );
    return result.rows;
  }

  // Get single product
  static async findById(id) {
    const result = await pool.query(
      `SELECT p.*, c.name as category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       WHERE p.id = $1`,
      [id]
    );
    return result.rows[0];
  }

  // Get low stock products
  static async findLowStock(store_id) {
    const result = await pool.query(
      `SELECT p.*, c.name as category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       WHERE p.store_id = $1 AND p.track_stock = true AND p.stock_qty <= p.min_stock
       ORDER BY p.stock_qty ASC`,
      [store_id]
    );
    return result.rows;
  }

  // Create product
  static async create(data) {
    const {
      store_id,
      category_id,
      sku,
      name,
      description,
      image_url,
      price,
      cost_price,
      track_stock,
      stock_qty,
      min_stock,
      is_available,
      is_active,
      sort_order,
    } = data;

    const result = await pool.query(
      `INSERT INTO products 
       (store_id, category_id, sku, name, description, image_url, price, cost_price, 
        track_stock, stock_qty, min_stock, is_available, is_active, sort_order) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING *`,
      [
        store_id,
        category_id,
        sku || null,
        name,
        description || null,
        image_url || null,
        price,
        cost_price || 0,
        track_stock !== undefined ? track_stock : false,
        stock_qty || 0,
        min_stock || 0,
        is_available !== undefined ? is_available : true,
        is_active !== undefined ? is_active : true,
        sort_order || 0,
      ]
    );
    
    return result.rows[0];
  }

  // Update product
  static async update(id, data) {
    const {
      category_id,
      sku,
      name,
      description,
      image_url,
      price,
      cost_price,
      track_stock,
      stock_qty,
      min_stock,
      is_available,
      is_active,
      sort_order,
    } = data;

    const result = await pool.query(
      `UPDATE products 
       SET category_id = $1, sku = $2, name = $3, description = $4, image_url = $5, 
           price = $6, cost_price = $7, track_stock = $8, stock_qty = $9, min_stock = $10,
           is_available = $11, is_active = $12, sort_order = $13
       WHERE id = $14`,
      [
        category_id,
        sku || null,
        name,
        description,
        image_url,
        price,
        cost_price,
        track_stock,
        stock_qty,
        min_stock,
        is_available,
        is_active,
        sort_order,
        id,
      ]
    );
    return result;
  }

  // Update stock only
  static async updateStock(id, stock_qty) {
    const result = await pool.query(
      `UPDATE products SET stock_qty = $1 WHERE id = $2`,
      [stock_qty, id]
    );
    return result;
  }

  // Reduce stock atomically with validation (fail if insufficient)
  static async reduceStockAtomic(id, quantity) {
    const result = await pool.query(
      `UPDATE products 
       SET stock_qty = stock_qty - $1::DECIMAL
       WHERE id = $2 AND track_stock = true AND stock_qty >= $1::DECIMAL
       RETURNING stock_qty`,
      [quantity, id]
    );
    
    // Return false if stock was insufficient (no rows updated)
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  }

  // Reduce stock (for sales/orders)
  static async reduceStock(id, quantity) {
    const result = await pool.query(
      `UPDATE products 
       SET stock_qty = stock_qty - $1::DECIMAL
       WHERE id = $2 AND track_stock = true 
       RETURNING stock_qty`,
      [quantity, id]
    );
    
    if (result.rows.length === 0) {
      throw new Error('Product not found or does not track stock');
    }
    
    return result.rows[0];
  }

  // Increase stock (for restocking)
  static async increaseStock(id, quantity) {
    // Ensure quantity is a number and handle DECIMAL correctly
    const qty = parseFloat(quantity);
    
    if (isNaN(qty)) {
      throw new Error(`Invalid quantity: ${quantity}`);
    }
    
    console.log(`    [ProductModel] increaseStock called: id=${id}, qty=${qty}`);
    
    // First check if product exists and track_stock status
    const checkResult = await pool.query(
      `SELECT id, name, track_stock, stock_qty FROM products WHERE id = $1`,
      [id]
    );
    
    if (checkResult.rows.length === 0) {
      console.log(`    ❌ Product not found: ${id}`);
      throw new Error('Product not found');
    }
    
    const product = checkResult.rows[0];
    console.log(`    📋 Product found: ${product.name}, track_stock=${product.track_stock}, stock_qty=${product.stock_qty} (type: ${typeof product.stock_qty})`);
    
    if (!product.track_stock) {
      console.log(`    ❌ Product doesn't track stock: ${product.name}`);
      throw new Error('Product does not track stock');
    }
    
    const newStock = parseFloat(product.stock_qty) + qty;
    console.log(`    📦 Calculating: ${product.stock_qty} + ${qty} = ${newStock}`);
    
    // Use CAST to ensure proper DECIMAL handling in PostgreSQL
    const result = await pool.query(
      `UPDATE products 
       SET stock_qty = stock_qty + $1::DECIMAL
       WHERE id = $2
       RETURNING id, name, stock_qty`,
      [qty, id]
    );
    
    if (result.rows.length === 0) {
      console.log(`    ❌ Update failed for product: ${id}`);
      throw new Error('Failed to update stock');
    }
    
    const updated = result.rows[0];
    console.log(`    ✅ Stock updated: ${updated.name}, new stock = ${updated.stock_qty}`);
    
    return updated;
  }

  // Delete product
  static async remove(id) {
    const result = await pool.query(`DELETE FROM products WHERE id = $1`, [id]);
    return result;
  }

  // Check if product is used in orders
  static async isUsedInOrders(id) {
    const result = await pool.query(
      `SELECT COUNT(*) as count FROM order_items WHERE product_id = $1`,
      [id]
    );
    return result.rows[0].count > 0;
  }

  // Check if product has stock movements
  static async hasStockMovements(id) {
    const result = await pool.query(
      `SELECT COUNT(*) as count FROM stock_movements WHERE product_id = $1`,
      [id]
    );
    return result.rows[0].count > 0;
  }

  // Add stock movement history
  static async addStockMovement(data) {
    const { store_id, product_id, type, quantity, reference_type, reference_id, notes, created_by } = data;

    console.log(`    [ProductModel] addStockMovement: type=${type}, qty=${quantity}, notes=${notes}`);

    // Get current stock
    const product = await this.findById(product_id);
    if (!product) {
      throw new Error('Product not found');
    }

    const qty_change = parseFloat(quantity); // Can be positive or negative
    const qty_after = parseFloat(product.stock_qty) + qty_change;

    console.log(`    [ProductModel] Before: stock_qty=${product.stock_qty}, After: stock_qty=${qty_after}`);

    const result = await pool.query(
      `INSERT INTO stock_movements 
       (store_id, product_id, type, qty_change, qty_after, reference_type, reference_id, notes, created_by) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [store_id, product_id, type, qty_change, qty_after, reference_type || null, reference_id || null, notes || null, created_by || null]
    );
    
    console.log(`    [ProductModel] addStockMovement result: ID=${result.rows[0].id}`);
    
    return result.rows[0];
  }

  // Get stock movement history
  static async getStockHistory(product_id, limit = 50) {
    const result = await pool.query(
      `SELECT sm.*, u.name as created_by_name 
       FROM stock_movements sm 
       LEFT JOIN users u ON sm.created_by = u.id 
       WHERE sm.product_id = $1 
       ORDER BY sm.created_at DESC 
       LIMIT $2`,
      [product_id, limit]
    );
    return result.rows;
  }
}

module.exports = ProductModel;
