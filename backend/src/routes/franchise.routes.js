const express = require('express');
const router = express.Router({ mergeParams: true });
const FranchiseController = require('../controllers/franchise.controller');
const { authenticate, authorize, checkStoreAccess } = require('../middlewares/auth.middleware');

// Apply auth middleware to all routes
router.use(authenticate);
router.use(checkStoreAccess);

// Debug middleware
router.use((req, res, next) => {
  console.log('Franchise route handler:', req.method, req.path, 'Full URL:', req.originalUrl);
  next();
});

// ==================== FRANCHISE PRODUCTS ROUTES ====================

// READ operations - allowed for all authenticated users
router.get('/', FranchiseController.getProducts);
router.get('/:productId', FranchiseController.getProductById);

// WRITE operations - only superuser can CRUD
// Bulk create products (must be before POST '/')
router.post('/bulk', authorize('superuser'), FranchiseController.bulkCreateProducts);

// Create product
router.post('/', authorize('superuser'), FranchiseController.createProduct);

// Update product
router.put('/:productId', authorize('superuser'), FranchiseController.updateProduct);

// Delete product
router.delete('/:productId', authorize('superuser'), FranchiseController.deleteProduct);

module.exports = router;
