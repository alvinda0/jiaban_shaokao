const AuditLog = require('../models/audit.model');

/**
 * GET /api/audit-logs - Dapatkan semua audit logs
 */
exports.getAllAuditLogs = async (req, res) => {
  try {
    // Check permission - hanya owner atau superuser yang bisa lihat semua audit logs
    const userRole = req.user?.role || req.user?.role_name
    if (!['owner', 'superuser'].includes(userRole)) {
      return res.status(403).json({
        message: 'Unauthorized: Only owner or superuser can view audit logs',
      });
    }

    const { userId, username, action, resourceType, ipAddress, limit = 50, offset = 0, sort = 'created_at', order = 'DESC' } = req.query;

    const filters = {
      userId: userId ? parseInt(userId) : null,
      username, // Bisa filter "customer" atau username lain
      action,
      resourceType,
      ipAddress,
      limit: Math.min(parseInt(limit) || 50, 500), // Max 500
      offset: parseInt(offset) || 0,
      sortBy: sort,
      sortOrder: order,
    };

    const logs = await AuditLog.getAll(filters);
    const total = await AuditLog.getCount(filters);

    res.json({
      data: logs,
      pagination: {
        total,
        limit: filters.limit,
        offset: filters.offset,
        pages: Math.ceil(total / filters.limit),
      },
    });
  } catch (error) {
    console.error('Error getting audit logs:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * GET /api/audit-logs/user/:userId - Dapatkan audit logs untuk user tertentu
 */
exports.getAuditLogsByUser = async (req, res) => {
  try {
    // Check permission
    const userRole = req.user?.role || req.user?.role_name
    const { userId } = req.params;
    
    if (
      !['owner', 'superuser'].includes(userRole) &&
      req.user?.id !== parseInt(userId) &&
      req.user?.user_id !== parseInt(userId)
    ) {
      return res.status(403).json({
        message: 'Unauthorized',
      });
    }

    const { limit = 50, offset = 0 } = req.query;
    const logs = await AuditLog.getByUserId(
      parseInt(userId),
      Math.min(parseInt(limit) || 50, 500),
      parseInt(offset) || 0
    );

    res.json({
      data: logs,
      userId,
    });
  } catch (error) {
    console.error('Error getting audit logs by user:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * GET /api/audit-logs/resource/:resourceType/:resourceId - Dapatkan audit logs untuk resource tertentu
 */
exports.getAuditLogsByResource = async (req, res) => {
  try {
    // Check permission
    const userRole = req.user?.role || req.user?.role_name
    if (!['owner', 'superuser'].includes(userRole)) {
      return res.status(403).json({
        message: 'Unauthorized: Only owner or superuser can view resource audit logs',
      });
    }

    const { resourceType, resourceId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const logs = await AuditLog.getByResource(
      resourceType,
      parseInt(resourceId),
      Math.min(parseInt(limit) || 50, 500),
      parseInt(offset) || 0
    );

    res.json({
      data: logs,
      resource: {
        type: resourceType,
        id: resourceId,
      },
    });
  } catch (error) {
    console.error('Error getting audit logs by resource:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * GET /api/audit-logs/ip/:ipAddress - Dapatkan audit logs dari IP tertentu
 */
exports.getAuditLogsByIp = async (req, res) => {
  try {
    // Check permission
    const userRole = req.user?.role || req.user?.role_name
    if (!['owner', 'superuser'].includes(userRole)) {
      return res.status(403).json({
        message: 'Unauthorized',
      });
    }

    const { ipAddress } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const logs = await AuditLog.getByIpAddress(
      ipAddress,
      Math.min(parseInt(limit) || 50, 500),
      parseInt(offset) || 0
    );

    res.json({
      data: logs,
      ipAddress,
    });
  } catch (error) {
    console.error('Error getting audit logs by IP:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * GET /api/audit-logs/stats - Dapatkan statistik audit logs
 */
exports.getAuditStats = async (req, res) => {
  try {
    // Check permission
    const userRole = req.user?.role || req.user?.role_name
    if (!['owner', 'superuser'].includes(userRole)) {
      return res.status(403).json({
        message: 'Unauthorized',
      });
    }

    const db = require('../config/db');

    // Get stats
    const statsQuery = `
      SELECT 
        COUNT(*) as total_logs,
        COUNT(DISTINCT user_id) as unique_users,
        COUNT(DISTINCT ip_address) as unique_ips,
        COUNT(CASE WHEN action = 'POST' THEN 1 END) as post_count,
        COUNT(CASE WHEN action = 'PUT' THEN 1 END) as put_count,
        COUNT(CASE WHEN action = 'PATCH' THEN 1 END) as patch_count,
        COUNT(CASE WHEN action = 'DELETE' THEN 1 END) as delete_count,
        COUNT(CASE WHEN status_code >= 400 THEN 1 END) as error_count
      FROM audit_logs
      WHERE created_at >= NOW() - INTERVAL '30 days'
    `;

    const result = await db.pool.query(statsQuery);
    const stats = result.rows[0];

    // Top users
    const topUsersQuery = `
      SELECT user_id, username, user_role, COUNT(*) as action_count
      FROM audit_logs
      WHERE created_at >= NOW() - INTERVAL '7 days'
      GROUP BY user_id, username, user_role
      ORDER BY action_count DESC
      LIMIT 10
    `;
    const topUsersResult = await db.pool.query(topUsersQuery);

    // Top resources
    const topResourcesQuery = `
      SELECT resource_type, COUNT(*) as change_count
      FROM audit_logs
      WHERE created_at >= NOW() - INTERVAL '7 days'
      GROUP BY resource_type
      ORDER BY change_count DESC
      LIMIT 10
    `;
    const topResourcesResult = await db.pool.query(topResourcesQuery);

    res.json({
      stats: {
        total: parseInt(stats.total_logs),
        uniqueUsers: parseInt(stats.unique_users),
        uniqueIps: parseInt(stats.unique_ips),
        actions: {
          post: parseInt(stats.post_count),
          put: parseInt(stats.put_count),
          patch: parseInt(stats.patch_count),
          delete: parseInt(stats.delete_count),
        },
        errors: parseInt(stats.error_count),
      },
      topUsers: topUsersResult.rows,
      topResources: topResourcesResult.rows,
    });
  } catch (error) {
    console.error('Error getting audit stats:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * DELETE /api/audit-logs/:id - Hapus audit log (admin only)
 */
exports.deleteAuditLog = async (req, res) => {
  try {
    // Check permission
    const userRole = req.user?.role || req.user?.role_name
    if (!['owner', 'superuser'].includes(userRole)) {
      return res.status(403).json({
        message: 'Unauthorized',
      });
    }

    const db = require('../config/db');
    const { id } = req.params;

    await db.pool.query('DELETE FROM audit_logs WHERE id = $1', [id]);

    res.json({
      message: 'Audit log deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting audit log:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
