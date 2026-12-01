const express = require('express');
const router = express.Router();
const auditController = require('../controllers/audit.controller');
const authMiddleware = require('../middlewares/auth.middleware');

// Semua route memerlukan authentication
router.use(authMiddleware.authenticate);

// GET audit logs
router.get('/', auditController.getAllAuditLogs);

// GET audit logs by user
router.get('/user/:userId', auditController.getAuditLogsByUser);

// GET audit logs by resource
router.get('/resource/:resourceType/:resourceId', auditController.getAuditLogsByResource);

// GET audit logs by IP
router.get('/ip/:ipAddress', auditController.getAuditLogsByIp);

// GET audit stats
router.get('/stats', auditController.getAuditStats);

// DELETE audit log
router.delete('/:id', auditController.deleteAuditLog);

module.exports = router;
