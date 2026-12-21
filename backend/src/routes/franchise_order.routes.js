const express = require('express');
const router = express.Router({ mergeParams: true });
const FranchiseOrderController = require('../controllers/franchise_order.controller');
const { authenticate, authorize, checkStoreAccess } = require('../middlewares/auth.middleware');

// Apply auth middleware to all routes
router.use(authenticate);
router.use(checkStoreAccess);

// Debug middleware
router.use((req, res, next) => {
  console.log('Franchise Order route handler:', req.method, req.path, 'Full URL:', req.originalUrl);
  next();
});

// ==================== FRANCHISE ORDERS ROUTES ====================

// READ operations - allowed for all authenticated users
router.get('/', FranchiseOrderController.getOrders);
router.get('/export', FranchiseOrderController.exportOrders);
router.get('/:orderId', FranchiseOrderController.getOrderById);

// WRITE operations - only superuser can CRUD
// Create order
router.post('/', authorize('superuser'), FranchiseOrderController.createOrder);

// Update order status
router.patch('/:orderId/status', authorize('superuser'), FranchiseOrderController.updateOrderStatus);

// Record payment (utang -> bayar)
router.post('/:orderId/payments', authorize('superuser'), FranchiseOrderController.recordPayment);

// Update order
router.put('/:orderId', authorize('superuser'), FranchiseOrderController.updateOrder);

// Delete order
router.delete('/:orderId', authorize('superuser'), FranchiseOrderController.deleteOrder);

// Add item to order
router.post('/:orderId/items', authorize('superuser'), FranchiseOrderController.addItemToOrder);

// Remove item from order
router.delete('/:orderId/items/:itemId', authorize('superuser'), FranchiseOrderController.removeItemFromOrder);

module.exports = router;
