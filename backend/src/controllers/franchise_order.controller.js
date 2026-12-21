const FranchiseOrderModel = require('../models/franchise_order.model');

class FranchiseOrderController {
  // Get all orders
  static async getOrders(req, res) {
    try {
      const { storeId } = req.params;
      const { page, limit, status } = req.query;

      const result = await FranchiseOrderModel.getOrders(storeId, { page, limit, status });

      res.json({
        success: true,
        data: result.data,
        count: result.data.length,
        pagination: result.pagination
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  // Get order by ID with items
  static async getOrderById(req, res) {
    try {
      const { storeId, orderId } = req.params;

      const order = await FranchiseOrderModel.getOrderById(orderId, storeId);

      res.json({
        success: true,
        data: order
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message
      });
    }
  }

  // Create order with items
  static async createOrder(req, res) {
    try {
      const { storeId } = req.params;
      const { orderNumber, items, notes, orderDate } = req.body;

      if (!orderNumber || !items || items.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Order number and items are required'
        });
      }

      const order = await FranchiseOrderModel.createOrder(storeId, {
        orderNumber,
        items,
        notes,
        orderDate
      });

      res.status(201).json({
        success: true,
        message: 'Order created successfully',
        data: order
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // Update order status (unpaid -> paid)
  static async updateOrderStatus(req, res) {
    try {
      const { storeId, orderId } = req.params;
      const { status } = req.body;

      if (!status) {
        return res.status(400).json({
          success: false,
          message: 'Status is required'
        });
      }

      const order = await FranchiseOrderModel.updateOrderStatus(orderId, storeId, status);

      res.json({
        success: true,
        message: 'Order status updated successfully',
        data: order
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // Record payment
  static async recordPayment(req, res) {
    try {
      const { storeId, orderId } = req.params;
      const { paidAmount } = req.body;

      if (!paidAmount || paidAmount <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Valid paid amount is required'
        });
      }

      const order = await FranchiseOrderModel.recordPayment(orderId, storeId, paidAmount);

      res.json({
        success: true,
        message: 'Payment recorded successfully',
        data: order
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // Update order
  static async updateOrder(req, res) {
    try {
      const { storeId, orderId } = req.params;
      const { notes } = req.body;

      const order = await FranchiseOrderModel.updateOrder(orderId, storeId, { notes });

      res.json({
        success: true,
        message: 'Order updated successfully',
        data: order
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // Delete order (hanya kalau pending)
  static async deleteOrder(req, res) {
    try {
      const { storeId, orderId } = req.params;

      await FranchiseOrderModel.deleteOrder(orderId, storeId);

      res.json({
        success: true,
        message: 'Order deleted successfully'
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // Add item to order
  static async addItemToOrder(req, res) {
    try {
      const { storeId, orderId } = req.params;
      const { productId, productName, quantity, unitPrice, notes } = req.body;

      if (!productId || !productName || !quantity || !unitPrice) {
        return res.status(400).json({
          success: false,
          message: 'Product ID, name, quantity, and unit price are required'
        });
      }

      const item = await FranchiseOrderModel.addItemToOrder(orderId, storeId, {
        productId,
        productName,
        quantity,
        unitPrice,
        notes
      });

      res.status(201).json({
        success: true,
        message: 'Item added to order',
        data: item
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // Remove item from order
  static async removeItemFromOrder(req, res) {
    try {
      const { storeId, orderId, itemId } = req.params;

      await FranchiseOrderModel.removeItemFromOrder(orderId, itemId, storeId);

      res.json({
        success: true,
        message: 'Item removed from order'
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // Export orders to Excel
  static async exportOrders(req, res) {
    try {
      const { storeId } = req.params;
      const { startDate, endDate, status } = req.query;

      const data = await FranchiseOrderModel.getOrdersForExport(storeId, {
        startDate,
        endDate,
        status
      });

      res.json({
        success: true,
        data
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = FranchiseOrderController;
