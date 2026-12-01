import { useState } from 'react'
import { AuditLog } from '@/services/audit.service'
import AuditLogDetail from './AuditLogDetail'
import styles from './AuditLogsTable.module.css'

interface AuditLogsTableProps {
  logs: AuditLog[]
  loading: boolean
  pagination: {
    total: number
    limit: number
    offset: number
    pages: number
  }
  onPageChange: (page: number) => void
  onRefresh: () => void
}

export default function AuditLogsTable({
  logs,
  loading,
  pagination,
  onPageChange,
  onRefresh,
}: AuditLogsTableProps) {
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)
  const [showDetail, setShowDetail] = useState(false)

  const currentPage = Math.floor(pagination.offset / pagination.limit) + 1

  const getActionBadgeClass = (action: string) => {
    switch (action) {
      case 'POST':
        return styles.badgeGreen
      case 'PUT':
      case 'PATCH':
        return styles.badgeBlue
      case 'DELETE':
        return styles.badgeRed
      default:
        return styles.badgeBlue
    }
  }

  const getStatusBadgeClass = (statusCode: number) => {
    if (statusCode >= 200 && statusCode < 300) return styles.badgeGreen
    if (statusCode >= 300 && statusCode < 400) return styles.badgeBlue
    if (statusCode >= 400 && statusCode < 500) return styles.badgeOrange
    return styles.badgeRed
  }

  const handleRowClick = (log: AuditLog) => {
    setSelectedLog(log)
    setShowDetail(true)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString()
  }

  return (
    <>
      <div className={styles.container}>
        {/* Header with Refresh */}
        <div className={styles.header}>
          <h3 className={styles.headerTitle}>Recent Activity</h3>
          <button
            onClick={onRefresh}
            disabled={loading}
            className={styles.refreshButton}
          >
            🔄 Refresh
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className={styles.loading}>
            <div className={styles.loadingSpinner}>⏳</div>
            <p className={styles.loadingText}>Loading audit logs...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && logs.length === 0 && (
          <div className={styles.empty}>
            <p className={styles.emptyText}>No audit logs found</p>
          </div>
        )}

        {/* Table */}
        {!loading && logs.length > 0 && (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead className={styles.thead}>
                <tr>
                  <th className={styles.th}>Time</th>
                  <th className={styles.th}>User</th>
                  <th className={styles.th}>Action</th>
                  <th className={styles.th}>Resource</th>
                  <th className={styles.th}>Device</th>
                  <th className={styles.th}>IP Address</th>
                  <th className={styles.th}>Status</th>
                  <th className={styles.th}>Action</th>
                </tr>
              </thead>
              <tbody className={styles.tbody}>
                {logs.map((log) => (
                  <tr key={log.id} onClick={() => handleRowClick(log)}>
                    <td className={styles.td}>{formatDate(log.created_at)}</td>
                    <td className={styles.td}>
                      <div>
                        <p style={{ fontWeight: 500 }}>{log.username}</p>
                        <p style={{ fontSize: '0.75rem', color: '#6b7280' }}>{log.user_role || 'N/A'}</p>
                      </div>
                    </td>
                    <td className={styles.td}>
                      <span className={`${styles.badge} ${getActionBadgeClass(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <span className={styles.monospace}>{log.resource_type}</span>
                      {log.resource_id && <span style={{ color: '#6b7280' }}>#{log.resource_id}</span>}
                    </td>
                    <td className={styles.td}>{log.device_type}</td>
                    <td className={`${styles.td} ${styles.monospace}`}>{log.ip_address}</td>
                    <td className={styles.td}>
                      <span className={`${styles.badge} ${getStatusBadgeClass(log.status_code)}`}>
                        {log.status_code}
                      </span>
                    </td>
                    <td className={styles.td}>
                      <button
                        className={styles.actionButton}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleRowClick(log)
                        }}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {!loading && logs.length > 0 && (
        <div className={styles.pagination}>
          <div className={styles.paginationInfo}>
            Showing {pagination.offset + 1} to{' '}
            {Math.min(pagination.offset + pagination.limit, pagination.total)} of{' '}
            {pagination.total} records
          </div>
          <div className={styles.paginationButtons}>
            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className={styles.paginationButton}
            >
              Previous
            </button>
            {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
              const pageNum = currentPage - 2 + i
              if (pageNum < 1 || pageNum > pagination.pages) return null
              return (
                <button
                  key={pageNum}
                  onClick={() => onPageChange(pageNum)}
                  className={`${styles.paginationButton} ${
                    pageNum === currentPage ? styles.paginationButtonActive : ''
                  }`}
                >
                  {pageNum}
                </button>
              )
            })}
            <button
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === pagination.pages}
              className={styles.paginationButton}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetail && selectedLog && (
        <AuditLogDetail
          log={selectedLog}
          onClose={() => setShowDetail(false)}
        />
      )}
    </>
  )
}
