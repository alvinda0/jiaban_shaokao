const express = require('express');
const router = express.Router({ mergeParams: true });
const pinController = require('../controllers/pin.controller');
const { authenticate, authorize, checkStoreAccess } = require('../middlewares/auth.middleware');

// All PIN routes require authentication and captain/superuser/owner role
router.use(authenticate, authorize(['superuser', 'captain', 'admin', 'owner']), checkStoreAccess);

// Verify PIN
router.post('/', pinController.verifyPin);

// Cancel endpoints (CAPTAIN ONLY - requires PIN)
router.post('/orders/:id/cancel-full', (req, res, next) => {
  if (req.user?.role !== 'captain') {
    return res.status(403).json({ success: false, message: 'Only CAPTAIN can cancel orders' });
  }
  next();
}, pinController.cancelFullOrder);

// Cancel item endpoint (direct cancel)
router.post('/orders/:id/items/:item_id/cancel', (req, res, next) => {
  // Map URL params to expected names
  req.params.itemId = req.params.item_id;
  if (req.user?.role !== 'captain') {
    return res.status(403).json({ success: false, message: 'Only CAPTAIN can cancel items' });
  }
  next();
}, pinController.cancelOrderItem);

router.post('/orders/:id/items/:item_id/cancel/qty', (req, res, next) => {
  // Map URL params to expected names
  req.params.itemId = req.params.item_id;
  if (req.user?.role !== 'captain') {
    return res.status(403).json({ success: false, message: 'Only CAPTAIN can cancel items' });
  }
  next();
}, pinController.cancelOrderItem);

// Reduce item qty endpoint
router.post('/orders/:id/items/:item_id/reduce-qty', (req, res, next) => {
  // Map URL params to expected names
  req.params.itemId = req.params.item_id;
  if (req.user?.role !== 'captain') {
    return res.status(403).json({ success: false, message: 'Only CAPTAIN can reduce item qty' });
  }
  next();
}, pinController.reduceItemQty);

module.exports = router;
