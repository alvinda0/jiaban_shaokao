const AuditLog = require('../models/audit.model');

/**
 * Parse user agent untuk mendapatkan device type
 * @param {string} userAgent - User agent string
 * @returns {string} - Device type
 */
function parseDeviceType(userAgent = '') {
  if (!userAgent) return 'Unknown';

  const lowerUA = userAgent.toLowerCase();

  // Detect aplikasi khusus
  if (lowerUA.includes('postman')) return 'Postman';
  if (lowerUA.includes('insomnia')) return 'Insomnia';
  if (lowerUA.includes('thunder')) return 'Thunderclient';
  if (lowerUA.includes('curl')) return 'cURL';
  if (lowerUA.includes('wget')) return 'wget';

  // Browser detection
  if (lowerUA.includes('chrome')) return 'Chrome';
  if (lowerUA.includes('firefox')) return 'Firefox';
  if (lowerUA.includes('safari')) return 'Safari';
  if (lowerUA.includes('edge')) return 'Edge';
  if (lowerUA.includes('opera')) return 'Opera';

  // Mobile detection
  if (
    lowerUA.includes('mobile') ||
    lowerUA.includes('android') ||
    lowerUA.includes('iphone') ||
    lowerUA.includes('ipad')
  ) {
    if (lowerUA.includes('iphone') || lowerUA.includes('ipad')) return 'iOS';
    if (lowerUA.includes('android')) return 'Android';
    return 'Mobile';
  }

  return 'Unknown';
}

/**
 * Extract IP address dari request
 * @param {Object} req - Express request object
 * @returns {string} - IP address
 */
function getIpAddress(req) {
  return (
    req.headers['x-forwarded-for']?.split(',')[0].trim() ||
    req.headers['x-real-ip'] ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    req.ip ||
    'Unknown'
  );
}

/**
 * Dapatkan perubahan field-by-field antara old dan new data
 * @param {Object} oldData - Data sebelumnya
 * @param {Object} newData - Data baru
 * @returns {Object} - Perubahan field-by-field
 */
function getChanges(oldData = {}, newData = {}) {
  const changes = {};

  // Untuk POST, semua field adalah "added"
  if (!oldData || Object.keys(oldData).length === 0) {
    for (const [key, value] of Object.entries(newData)) {
      changes[key] = {
        old: null,
        new: value,
        type: 'added',
      };
    }
    return changes;
  }

  // Untuk PUT/PATCH/DELETE, track perubahan
  const allKeys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);

  for (const key of allKeys) {
    const oldValue = oldData[key];
    const newValue = newData[key];

    if (oldValue !== newValue) {
      if (!(key in oldData)) {
        changes[key] = {
          old: null,
          new: newValue,
          type: 'added',
        };
      } else if (!(key in newData)) {
        changes[key] = {
          old: oldValue,
          new: null,
          type: 'removed',
        };
      } else {
        changes[key] = {
          old: oldValue,
          new: newValue,
          type: 'modified',
        };
      }
    }
  }

  return changes;
}

/**
 * Log audit untuk operasi
 * @param {Object} options - Options
 */
async function logAudit(options = {}) {
  const {
    req,
    action, // POST, PUT, PATCH, DELETE
    resourceType,
    resourceId,
    oldData,
    newData,
    statusCode = 200,
    errorMessage,
  } = options;

  if (!req || !action || !resourceType) {
    console.warn('Invalid audit log options:', { action, resourceType });
    return;
  }

  const ipAddress = getIpAddress(req);
  const userAgent = req.headers['user-agent'] || '';
  const deviceType = parseDeviceType(userAgent);

  // Jika tidak ada user (public access), gunakan "customer"
  const username = req.user?.username || 'customer';
  const userId = req.user?.id || null;
  const userRole = req.user?.role || null;

  const auditData = {
    userId,
    username,
    userRole,
    action,
    resourceType,
    resourceId,
    endpoint: req.originalUrl || req.url,
    ipAddress,
    userAgent,
    deviceType,
    oldData,
    newData,
    changes: getChanges(oldData, newData),
    statusCode,
    errorMessage,
  };

  // Simpan ke database secara async (tidak perlu menunggu)
  AuditLog.create(auditData).catch((err) => {
    console.error('Failed to create audit log:', err);
  });

  return auditData;
}

/**
 * Middleware untuk capture audit log
 * Gunakan sebelum routing untuk capture semua request
 * Tidak require authentication - capture semua request including public
 */
function auditLogMiddleware() {
  return (req, res, next) => {
    // Simpan original request method dan body
    const originalSend = res.send;
    const originalJson = res.json;
    const requestMethod = req.method;
    const requestBody = req.body || {};

    // Override send untuk capture response
    res.send = function (data) {
      res.send = originalSend;
      return res.send(data);
    };

    // Override json untuk capture response
    res.json = function (data) {
      res.json = originalJson;

      // Hanya log untuk POST, PUT, PATCH, DELETE
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(requestMethod)) {
        // Determine resource type dari URL
        const urlParts = req.originalUrl.split('/').filter((p) => p);
        const resourceType = urlParts.length > 1 ? urlParts[1] : 'unknown';

        // Skip audit logging untuk endpoints tertentu yang tidak perlu
        const skipEndpoints = ['/api/auth/login', '/api/auth/logout', '/api/auth/register'];
        const skipAudit = skipEndpoints.some(ep => req.originalUrl.includes(ep));

        if (!skipAudit) {
          // Log setelah response dikirim
          setImmediate(() => {
            logAudit({
              req,
              action: requestMethod,
              resourceType,
              resourceId: null, // Bisa di-override di controller
              oldData: null, // Bisa di-override di controller
              newData: requestBody,
              statusCode: res.statusCode,
              errorMessage:
                res.statusCode >= 400 && data?.message ? data.message : null,
            }).catch((err) => {
              console.error('Audit log error:', err);
            });
          });
        }
      }

      return res.json.call(this, data);
    };

    next();
  };
}

module.exports = {
  logAudit,
  auditLogMiddleware,
  parseDeviceType,
  getIpAddress,
  getChanges,
};
