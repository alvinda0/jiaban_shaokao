const { pool } = require('../config/db');

class FranchiseOrderModel {
  // ==================== FRANCHISE ORDERS ====================

  // Get all orders with pagination
  static async getOrders(storeId, filters = {}) {
    try {
      const page = Math.max(1, parseInt(filters.page) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(filters.limit) || 10));
      const offset = (page - 1) * limit;
      const status = filters.status || null;
      const search = filters.search || null;

      let countQuery = 'SELECT COUNT(*) FROM franchise_orders WHERE store_id = $1';
      let query = `SELECT * FROM franchise_orders WHERE store_id = $1`;
      const params = [storeId];
      let paramIndex = 2;

      if (status) {
        countQuery += ` AND status = $${paramIndex}`;
        query += ` AND status = $${paramIndex}`;
        params.push(status);
        paramIndex++;
      }

      if (search) {
        countQuery += ` AND order_number ILIKE $${paramIndex}`;
        query += ` AND order_number ILIKE $${paramIndex}`;
        params.push(`%${search}%`);
        paramIndex++;
      }

      query += ' ORDER BY created_at DESC LIMIT $' + paramIndex + ' OFFSET $' + (paramIndex + 1);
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
      throw new Error(`Error getting orders: ${error.message}`);
    }
  }

  // Get order by ID with items
  static async getOrderById(orderId, storeId) {
    try {
      const orderResult = await pool.query(
        `SELECT * FROM franchise_orders WHERE id = $1 AND store_id = $2`,
        [orderId, storeId]
      );

      if (orderResult.rows.length === 0) {
        throw new Error('Order not found');
      }

      const order = orderResult.rows[0];

      // Get order items
      const itemsResult = await pool.query(
        `SELECT * FROM franchise_order_items WHERE order_id = $1 ORDER BY created_at ASC`,
        [orderId]
      );

      return {
        ...order,
        items: itemsResult.rows
      };
    } catch (error) {
      throw new Error(`Error getting order: ${error.message}`);
    }
  }

  // Create order with items
  static async createOrder(storeId, orderData) {
    try {
      const { orderNumber, items, notes, orderDate } = orderData;

      if (!orderNumber || !Array.isArray(items) || items.length === 0) {
        throw new Error('Order number and items are required');
      }

      // Start transaction
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Calculate total amount
        const totalAmount = items.reduce((sum, item) => sum + (item.lineTotal || 0), 0);

        // Create order with custom orderDate if provided
        const orderResult = await client.query(
          `INSERT INTO franchise_orders (store_id, order_number, total_amount, notes, status, order_date, pb1_percentage)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING *`,
          [storeId, orderNumber, totalAmount, notes || null, 'unpaid', orderDate || new Date().toISOString().split('T')[0], 10.00]
        );

        const order = orderResult.rows[0];

        // Create order items
        const createdItems = [];
        for (const item of items) {
          const itemResult = await client.query(
            `INSERT INTO franchise_order_items (order_id, product_id, product_name, quantity, unit_price, line_total, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
              order.id,
              item.productId,
              item.productName,
              item.quantity,
              item.unitPrice,
              item.lineTotal || 0,
              item.notes || null
            ]
          );
          createdItems.push(itemResult.rows[0]);
        }

        await client.query('COMMIT');

        return {
          ...order,
          items: createdItems
        };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      throw new Error(`Error creating order: ${error.message}`);
    }
  }

  // Update order status (unpaid -> paid)
  static async updateOrderStatus(orderId, storeId, status) {
    try {
      const validStatuses = ['unpaid', 'paid'];
      if (!validStatuses.includes(status)) {
        throw new Error('Invalid status. Must be unpaid or paid');
      }

      // If status is being set to 'paid', set paid_amount to total_amount
      let query = `UPDATE franchise_orders SET status = $1, updated_at = CURRENT_TIMESTAMP`;
      let params = [status, orderId, storeId];
      
      if (status === 'paid') {
        query = `UPDATE franchise_orders SET status = $1, paid_amount = total_amount, updated_at = CURRENT_TIMESTAMP`;
      }
      
      query += ` WHERE id = $2 AND store_id = $3 RETURNING *`;

      const result = await pool.query(query, params);

      if (result.rows.length === 0) {
        throw new Error('Order not found');
      }

      return result.rows[0];
    } catch (error) {
      throw new Error(`Error updating order status: ${error.message}`);
    }
  }

  // Update order
  static async updateOrder(orderId, storeId, orderData) {
    try {
      const { notes, pb1_percentage } = orderData;

      let query = `UPDATE franchise_orders SET `;
      const params = [];
      let paramIndex = 1;

      if (notes !== undefined) {
        query += `notes = $${paramIndex}`;
        params.push(notes);
        paramIndex++;
      }

      if (pb1_percentage !== undefined) {
        if (params.length > 0) query += `, `;
        query += `pb1_percentage = $${paramIndex}`;
        params.push(pb1_percentage);
        paramIndex++;
      }

      query += `, updated_at = CURRENT_TIMESTAMP WHERE id = $${paramIndex} AND store_id = $${paramIndex + 1} RETURNING *`;
      params.push(orderId, storeId);

      const result = await pool.query(query, params);

      if (result.rows.length === 0) {
        throw new Error('Order not found');
      }

      return result.rows[0];
    } catch (error) {
      throw new Error(`Error updating order: ${error.message}`);
    }
  }

  // Delete order (hanya kalau unpaid)
  static async deleteOrder(orderId, storeId) {
    try {
      // Check if order is unpaid
      const checkResult = await pool.query(
        `SELECT status FROM franchise_orders WHERE id = $1 AND store_id = $2`,
        [orderId, storeId]
      );

      if (checkResult.rows.length === 0) {
        throw new Error('Order not found');
      }

      if (checkResult.rows[0].status !== 'unpaid') {
        throw new Error('Can only delete unpaid orders');
      }

      // Delete order (cascade delete items)
      const result = await pool.query(
        `DELETE FROM franchise_orders WHERE id = $1 AND store_id = $2 RETURNING id`,
        [orderId, storeId]
      );

      return result.rows[0];
    } catch (error) {
      throw new Error(`Error deleting order: ${error.message}`);
    }
  }

  // Add item to order
  static async addItemToOrder(orderId, storeId, itemData) {
    try {
      const { productId, productName, quantity, unitPrice, notes } = itemData;
      const lineTotal = quantity * unitPrice;

      // Get order
      const orderResult = await pool.query(
        `SELECT * FROM franchise_orders WHERE id = $1 AND store_id = $2`,
        [orderId, storeId]
      );

      if (orderResult.rows.length === 0) {
        throw new Error('Order not found');
      }

      // Add item
      const itemResult = await pool.query(
        `INSERT INTO franchise_order_items (order_id, product_id, product_name, quantity, unit_price, line_total, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [orderId, productId, productName, quantity, unitPrice, lineTotal, notes || null]
      );

      // Update order total
      const totalsResult = await pool.query(
        `SELECT SUM(line_total) as total FROM franchise_order_items WHERE order_id = $1`,
        [orderId]
      );

      await pool.query(
        `UPDATE franchise_orders SET total_amount = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [totalsResult.rows[0].total || 0, orderId]
      );

      return itemResult.rows[0];
    } catch (error) {
      throw new Error(`Error adding item to order: ${error.message}`);
    }
  }

  // Record payment
  static async recordPayment(orderId, storeId, paidAmount) {
    try {
      if (paidAmount <= 0) {
        throw new Error('Paid amount must be greater than 0');
      }

      // Get current order
      const orderResult = await pool.query(
        `SELECT total_amount, paid_amount, status FROM franchise_orders WHERE id = $1 AND store_id = $2`,
        [orderId, storeId]
      );

      if (orderResult.rows.length === 0) {
        throw new Error('Order not found');
      }

      const order = orderResult.rows[0];
      const newPaidAmount = parseFloat(order.paid_amount) + parseFloat(paidAmount);

      if (newPaidAmount > parseFloat(order.total_amount)) {
        throw new Error(`Paid amount exceeds total amount. Total: ${order.total_amount}, Paid: ${newPaidAmount}`);
      }

      // Update payment
      const newStatus = newPaidAmount >= parseFloat(order.total_amount) ? 'paid' : 'unpaid';
      const result = await pool.query(
        `UPDATE franchise_orders SET paid_amount = $1, status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *`,
        [newPaidAmount, newStatus, orderId]
      );

      return result.rows[0];
    } catch (error) {
      throw new Error(`Error recording payment: ${error.message}`);
    }
  }
  static async removeItemFromOrder(orderId, itemId, storeId) {
    try {
      // Check item belongs to order
      const checkResult = await pool.query(
        `SELECT foi.* FROM franchise_order_items foi
         JOIN franchise_orders fo ON foi.order_id = fo.id
         WHERE foi.id = $1 AND foi.order_id = $2 AND fo.store_id = $3`,
        [itemId, orderId, storeId]
      );

      if (checkResult.rows.length === 0) {
        throw new Error('Item not found in order');
      }

      // Delete item
      await pool.query(
        `DELETE FROM franchise_order_items WHERE id = $1`,
        [itemId]
      );

      // Update order total
      const totalsResult = await pool.query(
        `SELECT SUM(line_total) as total FROM franchise_order_items WHERE order_id = $1`,
        [orderId]
      );

      await pool.query(
        `UPDATE franchise_orders SET total_amount = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [totalsResult.rows[0].total || 0, orderId]
      );

      return { success: true };
    } catch (error) {
      throw new Error(`Error removing item: ${error.message}`);
    }
  }

  static async getOrdersForExport(storeId, filters = {}) {
    try {
      const { startDate, endDate, status } = filters;

      let query = `
        SELECT 
          fo.id,
          fo.order_number,
          fo.order_date,
          fo.status,
          fo.total_amount,
          fo.paid_amount,
          fo.pb1_percentage,
          json_agg(
            json_build_object(
              'productName', foi.product_name,
              'quantity', foi.quantity,
              'unitPrice', foi.unit_price,
              'lineTotal', foi.line_total
            ) ORDER BY foi.id
          ) as items
        FROM franchise_orders fo
        LEFT JOIN franchise_order_items foi ON fo.id = foi.order_id
        WHERE fo.store_id = $1
      `;

      const params = [storeId];
      let paramCount = 1;

      // Filter by date range
      if (startDate) {
        paramCount++;
        query += ` AND fo.order_date >= $${paramCount}`;
        params.push(startDate);
      }

      if (endDate) {
        paramCount++;
        query += ` AND fo.order_date <= $${paramCount}`;
        params.push(endDate);
      }

      // Filter by status
      if (status) {
        paramCount++;
        query += ` AND fo.status = $${paramCount}`;
        params.push(status);
      }

      query += ` GROUP BY fo.id, fo.order_number, fo.order_date, fo.status, fo.total_amount, fo.paid_amount, fo.pb1_percentage
                 ORDER BY fo.order_date DESC, fo.id DESC`;

      const result = await pool.query(query, params);
      return result.rows;
    } catch (error) {
      throw new Error(`Error fetching orders for export: ${error.message}`);
    }
  }
}

module.exports = FranchiseOrderModel;
