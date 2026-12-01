/**
 * CONTOH IMPLEMENTASI AUDIT LOG DI ORDER CONTROLLER
 * 
 * Copy-paste snippet ini ke controller Anda untuk menambah audit logging
 */

// ===== TOP OF FILE =====
// Tambahkan import ini di paling atas order.controller.js:
const { auditCreate, auditPatch, auditDelete } = require('../services/audit.helper');


// ===== EXAMPLE 1: CREATE ORDER =====
const createOrder = async (req, res) => {
  try {
    const store_id = req.params.storeId || req.body.store_id;
    const { table_id, order_type, customer_name, items } = req.body;

    // ... validasi code ...

    // Create order
    const order = await OrderService.createOrder({
      store_id,
      table_id,
      order_type: order_type || 'dine_in',
      customer_name,
      // ... other fields ...
    });

    // Add items if provided
    if (items && items.length > 0) {
      for (const itemData of items) {
        await OrderService.addOrderItem(order.id, itemData, store_id);
      }
    }

    const fullOrder = await OrderService.getFullOrderDetails(order.id);

    // ===== AUDIT LOG - TAMBAHAN INI =====
    const orderDataForAudit = {
      id: order.id,
      order_number: order.order_number,
      store_id: order.store_id,
      table_id: order.table_id,
      order_type: order.order_type,
      status: order.status,
      total: order.total,
      customer_name: order.customer_name,
      items_count: fullOrder.items?.length || 0,
    };
    
    // Non-blocking audit log
    auditCreate(req, 'orders', order.id, orderDataForAudit, 201)
      .catch(err => console.error('Audit log error:', err));
    // =====================================

    return success(res, fullOrder, 'Order created successfully', 201);
  } catch (err) {
    console.error('Create order error:', err);
    
    // ===== AUDIT LOG ERROR - TAMBAHAN INI =====
    auditCreate(req, 'orders', null, {
      store_id: req.body.store_id,
      table_id: req.body.table_id,
      error: true,
    }, 500, err.message)
      .catch(err => console.error('Audit log error:', err));
    // ==========================================
    
    return error(res, err.message || 'Failed to create order', 500);
  }
};


// ===== EXAMPLE 2: UPDATE ORDER STATUS =====
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Get old data sebelum update
    const oldOrder = await OrderService.getOrderById(id);
    if (!oldOrder) {
      return error(res, 'Order not found', 404);
    }

    // Update status
    const updatedOrder = await OrderService.updateOrder(
      id,
      { status },
      oldOrder.store_id
    );

    // ===== AUDIT LOG PATCH - TAMBAHAN INI =====
    auditPatch(req, 'orders', id,
      { status: oldOrder.status },
      { status: updatedOrder.status },
      200
    ).catch(err => console.error('Audit log error:', err));
    // ==========================================

    return success(res, updatedOrder, 'Order status updated');
  } catch (err) {
    console.error('Update order status error:', err);
    return error(res, err.message || 'Failed to update order status', 500);
  }
};


// ===== EXAMPLE 3: DELETE ORDER =====
const deleteOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { store_id } = req.query;

    // Get order data sebelum delete
    const order = await OrderService.getOrderById(id, store_id);
    if (!order) {
      return error(res, 'Order not found', 404);
    }

    // Delete order
    await OrderService.deleteOrder(id);

    // ===== AUDIT LOG DELETE - TAMBAHAN INI =====
    const orderDataForAudit = {
      id: order.id,
      order_number: order.order_number,
      store_id: order.store_id,
      status: order.status,
      total: order.total,
    };
    
    auditDelete(req, 'orders', id, orderDataForAudit, 200)
      .catch(err => console.error('Audit log error:', err));
    // ===========================================

    return success(res, null, 'Order deleted successfully');
  } catch (err) {
    console.error('Delete order error:', err);
    return error(res, err.message || 'Failed to delete order', 500);
  }
};


// ===== EXAMPLE 4: ADD ORDER ITEM =====
const addOrderItem = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { storeId } = req.params;
    const { product_id, qty, variants, notes } = req.body;

    const item = await OrderService.addOrderItem(
      orderId,
      { product_id, qty, variants, notes },
      storeId
    );

    // ===== AUDIT LOG CREATE - TAMBAHAN INI =====
    auditCreate(req, 'order_items', item.id, {
      order_id: orderId,
      product_id,
      qty,
      variants,
      notes,
    }, 201)
      .catch(err => console.error('Audit log error:', err));
    // ==========================================

    return success(res, item, 'Item added successfully', 201);
  } catch (err) {
    console.error('Add item error:', err);
    return error(res, err.message || 'Failed to add item', 500);
  }
};


// ===== EXAMPLE 5: APPLY DISCOUNT =====
const applyDiscount = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { discount_type, discount_value, reason } = req.body;

    // Get old order state
    const oldOrder = await OrderService.getOrderById(orderId);

    // Apply discount
    const updatedOrder = await OrderService.applyDiscount(orderId, {
      discount_type,
      discount_value,
      reason,
    });

    // ===== AUDIT LOG - TAMBAHAN INI =====
    auditPatch(req, 'orders', orderId,
      {
        discount_type: oldOrder.discount_type,
        discount_value: oldOrder.discount_value,
        discount_reason: oldOrder.discount_reason,
      },
      {
        discount_type,
        discount_value,
        discount_reason: reason,
      },
      200
    ).catch(err => console.error('Audit log error:', err));
    // ====================================

    return success(res, updatedOrder, 'Discount applied successfully');
  } catch (err) {
    console.error('Apply discount error:', err);
    return error(res, err.message || 'Failed to apply discount', 500);
  }
};


/**
 * RINGKASAN:
 * 
 * 1. Import di top: const { auditCreate, auditPatch, auditDelete } = require('../services/audit.helper');
 * 
 * 2. Untuk CREATE (POST):
 *    auditCreate(req, 'orders', resourceId, newData, 201)
 *      .catch(err => console.error('Audit log error:', err));
 * 
 * 3. Untuk UPDATE (PUT/PATCH):
 *    auditPatch(req, 'orders', resourceId, oldData, newData, 200)
 *      .catch(err => console.error('Audit log error:', err));
 * 
 * 4. Untuk DELETE:
 *    auditDelete(req, 'orders', resourceId, oldData, 200)
 *      .catch(err => console.error('Audit log error:', err));
 * 
 * PENTING:
 * - Gunakan .catch() jangan await (non-blocking)
 * - Hanya pass data penting, jangan sensitive fields (password, token)
 * - Bisa handle error juga dengan pass 400+ status code
 * - Public orders otomatis tercatat sebagai "customer"
 * 
 * Selesai! Sekarang request POST/PUT/PATCH/DELETE akan tercatat di audit_logs table.
 */

module.exports = {
  createOrder,
  updateOrderStatus,
  deleteOrder,
  addOrderItem,
  applyDiscount,
};
