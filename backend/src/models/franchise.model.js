const { pool } = require('../config/db');

class FranchiseModel {
  // ==================== FRANCHISE PRODUCTS ====================

  // Get all products with pagination
  static async getProducts(storeId, filters = {}) {
    try {
      const page = Math.max(1, parseInt(filters.page) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(filters.limit) || 10));
      const offset = (page - 1) * limit;

      let countQuery = 'SELECT COUNT(*) FROM franchise_products WHERE store_id = $1';
      let query = `SELECT fp.*, s.name as store_name 
                   FROM franchise_products fp 
                   LEFT JOIN stores s ON fp.store_id = s.id 
                   WHERE fp.store_id = $1`;
      const params = [storeId];
      let paramIndex = 2;

      if (filters.search) {
        countQuery += ` AND product_name ILIKE $${paramIndex}`;
        query += ` AND fp.product_name ILIKE $${paramIndex}`;
        params.push(`%${filters.search}%`);
        paramIndex++;
      }

      query += ' ORDER BY fp.created_at DESC LIMIT $' + paramIndex + ' OFFSET $' + (paramIndex + 1);
      params.push(limit, offset);

      const [countResult, dataResult] = await Promise.all([
        pool.query(countQuery, params.slice(0, paramIndex - 1)),
        pool.query(query, params)
      ]);

      const total = parseInt(countResult.rows[0].count);
      const totalPages = Math.ceil(total / limit);

      return {
        data: dataResult.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      };
    } catch (error) {
      throw new Error(`Error getting products: ${error.message}`);
    }
  }

  // Get product by ID
  static async getProductById(productId, storeId) {
    try {
      const result = await pool.query(
        `SELECT fp.*, s.name as store_name 
         FROM franchise_products fp 
         LEFT JOIN stores s ON fp.store_id = s.id 
         WHERE fp.id = $1 AND fp.store_id = $2`,
        [productId, storeId]
      );
      return result.rows[0];
    } catch (error) {
      throw new Error(`Error getting product: ${error.message}`);
    }
  }

  // Create product
  static async createProduct(storeId, productData) {
    try {
      console.log('===== Model.createProduct called =====');
      console.log('storeId:', storeId);
      console.log('productData:', productData);
      
      const { productName, price } = productData;

      if (!productName || price === undefined) {
        throw new Error('Product name and price are required');
      }

      console.log('About to INSERT - storeId:', storeId, 'productName:', productName, 'price:', price);

      const insertResult = await pool.query(
        `INSERT INTO franchise_products (product_name, price, store_id)
        VALUES ($1, $2, $3)
        RETURNING *`,
        [productName, price, storeId]
      );

      const newProduct = insertResult.rows[0];

      // Get with store_name
      const result = await pool.query(
        `SELECT fp.*, s.name as store_name 
         FROM franchise_products fp 
         LEFT JOIN stores s ON fp.store_id = s.id 
         WHERE fp.id = $1`,
        [newProduct.id]
      );

      console.log('INSERT successful, returned:', result.rows[0]);
      return result.rows[0];
    } catch (error) {
      console.error('Model.createProduct error:', error);
      throw new Error(`Error creating product: ${error.message}`);
    }
  }

  // Update product
  static async updateProduct(productId, storeId, productData) {
    try {
      const { productName, price } = productData;

      await pool.query(
        `UPDATE franchise_products SET
          product_name = COALESCE($1, product_name),
          price = COALESCE($2, price),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $3 AND store_id = $4`,
        [productName, price, productId, storeId]
      );

      // Get updated product with store_name
      const result = await pool.query(
        `SELECT fp.*, s.name as store_name 
         FROM franchise_products fp 
         LEFT JOIN stores s ON fp.store_id = s.id 
         WHERE fp.id = $1 AND fp.store_id = $2`,
        [productId, storeId]
      );

      if (result.rows.length === 0) {
        throw new Error('Product not found');
      }

      return result.rows[0];
    } catch (error) {
      throw new Error(`Error updating product: ${error.message}`);
    }
  }

  // Delete product
  static async deleteProduct(productId, storeId) {
    try {
      const result = await pool.query(
        'DELETE FROM franchise_products WHERE id = $1 AND store_id = $2 RETURNING id',
        [productId, storeId]
      );

      if (result.rows.length === 0) {
        throw new Error('Product not found');
      }

      return result.rows[0];
    } catch (error) {
      throw new Error(`Error deleting product: ${error.message}`);
    }
  }

  // Bulk create products
  static async bulkCreateProducts(storeId, productsData) {
    try {
      const products = [];

      for (const productData of productsData) {
        const result = await this.createProduct(storeId, productData);
        products.push(result);
      }

      return products;
    } catch (error) {
      throw new Error(`Error bulk creating products: ${error.message}`);
    }
  }
}

module.exports = FranchiseModel;
