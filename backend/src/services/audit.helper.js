/**
 * Helper functions untuk integrasi audit logging di controllers
 */

const { logAudit } = require('./audit.service');

/**
 * Wrapper function untuk POST requests dengan audit logging
 * @param {Object} req - Express request object
 * @param {string} resourceType - Jenis resource (orders, products, dll)
 * @param {number} resourceId - ID resource yang baru dibuat
 * @param {Object} newData - Data yang baru dibuat
 * @param {number} statusCode - HTTP status code
 * @param {string} errorMessage - Error message jika ada
 */
async function auditCreate(req, resourceType, resourceId, newData, statusCode = 201, errorMessage = null) {
  return logAudit({
    req,
    action: 'POST',
    resourceType,
    resourceId,
    oldData: null,
    newData,
    statusCode,
    errorMessage,
  });
}

/**
 * Wrapper function untuk PUT requests dengan audit logging
 * @param {Object} req - Express request object
 * @param {string} resourceType - Jenis resource
 * @param {number} resourceId - ID resource yang diupdate
 * @param {Object} oldData - Data sebelum update
 * @param {Object} newData - Data setelah update
 * @param {number} statusCode - HTTP status code
 * @param {string} errorMessage - Error message jika ada
 */
async function auditUpdate(req, resourceType, resourceId, oldData, newData, statusCode = 200, errorMessage = null) {
  return logAudit({
    req,
    action: 'PUT',
    resourceType,
    resourceId,
    oldData,
    newData,
    statusCode,
    errorMessage,
  });
}

/**
 * Wrapper function untuk PATCH requests dengan audit logging
 * @param {Object} req - Express request object
 * @param {string} resourceType - Jenis resource
 * @param {number} resourceId - ID resource yang di-patch
 * @param {Object} oldData - Data sebelum patch
 * @param {Object} newData - Data setelah patch
 * @param {number} statusCode - HTTP status code
 * @param {string} errorMessage - Error message jika ada
 */
async function auditPatch(req, resourceType, resourceId, oldData, newData, statusCode = 200, errorMessage = null) {
  return logAudit({
    req,
    action: 'PATCH',
    resourceType,
    resourceId,
    oldData,
    newData,
    statusCode,
    errorMessage,
  });
}

/**
 * Wrapper function untuk DELETE requests dengan audit logging
 * @param {Object} req - Express request object
 * @param {string} resourceType - Jenis resource
 * @param {number} resourceId - ID resource yang didelete
 * @param {Object} oldData - Data sebelum delete
 * @param {number} statusCode - HTTP status code
 * @param {string} errorMessage - Error message jika ada
 */
async function auditDelete(req, resourceType, resourceId, oldData, statusCode = 200, errorMessage = null) {
  return logAudit({
    req,
    action: 'DELETE',
    resourceType,
    resourceId,
    oldData,
    newData: null,
    statusCode,
    errorMessage,
  });
}

module.exports = {
  auditCreate,
  auditUpdate,
  auditPatch,
  auditDelete,
};
