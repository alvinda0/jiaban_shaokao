import { AuditLog } from '@/services/audit.service'

interface AuditLogDetailProps {
  log: AuditLog
  onClose: () => void
}

export default function AuditLogDetail({ log, onClose }: AuditLogDetailProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString()
  }

  const formatJson = (data: any) => {
    return JSON.stringify(data, null, 2)
  }

  const getActionColor = (action: string) => {
    switch (action) {
      case 'POST':
        return 'bg-green-100 text-green-800'
      case 'PUT':
      case 'PATCH':
        return 'bg-blue-100 text-blue-800'
      case 'DELETE':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getChangeType = (type: string) => {
    switch (type) {
      case 'added':
        return { color: 'bg-green-50 border-l-4 border-green-500', icon: '➕' }
      case 'modified':
        return { color: 'bg-blue-50 border-l-4 border-blue-500', icon: '✏️' }
      case 'removed':
        return { color: 'bg-red-50 border-l-4 border-red-500', icon: '❌' }
      default:
        return { color: 'bg-gray-50 border-l-4 border-gray-500', icon: '•' }
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-800 px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-white">Audit Log Details</h2>
            <p className="text-blue-100 text-sm">ID: #{log.id}</p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white hover:bg-opacity-20 rounded-lg p-2"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                Action
              </label>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${getActionColor(log.action)}`}>
                {log.action}
              </span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                Status Code
              </label>
              <span className={`inline-block px-3 py-1 rounded text-sm font-semibold ${
                log.status_code >= 200 && log.status_code < 300
                  ? 'bg-green-100 text-green-800'
                  : log.status_code >= 400
                  ? 'bg-red-100 text-red-800'
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {log.status_code}
              </span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                Resource
              </label>
              <p className="text-gray-900 font-mono">
                {log.resource_type} {log.resource_id && `#${log.resource_id}`}
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase mb-1">
                Time
              </label>
              <p className="text-gray-900">{formatDate(log.created_at)}</p>
            </div>
          </div>

          {/* User & Device Info */}
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h3 className="font-semibold text-gray-900 mb-3">User & Device Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-gray-600 uppercase">Username</label>
                <p className="text-gray-900 mt-1">{log.username}</p>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 uppercase">Role</label>
                <p className="text-gray-900 mt-1">{log.user_role || 'N/A'}</p>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 uppercase">Device Type</label>
                <p className="text-gray-900 mt-1">{log.device_type}</p>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 uppercase">IP Address</label>
                <p className="text-gray-900 font-mono mt-1">{log.ip_address}</p>
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 uppercase">Endpoint</label>
                <p className="text-gray-900 font-mono text-sm mt-1 break-all">{log.endpoint}</p>
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-600 uppercase">User Agent</label>
                <p className="text-gray-900 text-sm mt-1 break-all">{log.user_agent}</p>
              </div>
            </div>
          </div>

          {/* Changes Summary */}
          {log.changes && Object.keys(log.changes).length > 0 && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">Changes Summary</h3>
              <div className="space-y-2">
                {Object.entries(log.changes).map(([field, change]: [string, any]) => {
                  const { color, icon } = getChangeType(change.type)
                  return (
                    <div key={field} className={`${color} p-3 rounded`}>
                      <div className="flex items-start gap-3">
                        <span className="text-lg flex-shrink-0">{icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 mb-1">{field}</p>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <span className="text-gray-600">Old:</span>
                              <p className="font-mono text-gray-900 break-all">
                                {change.old ? JSON.stringify(change.old) : '(empty)'}
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-600">New:</span>
                              <p className="font-mono text-gray-900 break-all">
                                {change.new ? JSON.stringify(change.new) : '(empty)'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Old Data */}
          {log.old_data && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">Old Data</h3>
              <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
                {formatJson(log.old_data)}
              </pre>
            </div>
          )}

          {/* New Data */}
          {log.new_data && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">New Data</h3>
              <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto text-sm">
                {formatJson(log.new_data)}
              </pre>
            </div>
          )}

          {/* Error Message */}
          {log.error_message && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
              <h3 className="font-semibold text-red-900 mb-2">Error</h3>
              <p className="text-red-700 text-sm">{log.error_message}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
