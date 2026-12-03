import { AuditLog } from '@/services/audit.service'
import { useState } from 'react'
import styles from './AuditLogDetail.module.css'

interface AuditLogDetailProps {
  log: AuditLog
  onClose: () => void
}

export default function AuditLogDetail({ log, onClose }: AuditLogDetailProps) {
  const [isClosing, setIsClosing] = useState(false)

  const handleClose = () => {
    setIsClosing(true)
    setTimeout(onClose, 300)
  }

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

  const getStatusColor = (statusCode: number) => {
    if (statusCode >= 200 && statusCode < 300) return styles.badgeGreen
    if (statusCode >= 300 && statusCode < 400) return styles.badgeBlue
    if (statusCode >= 400 && statusCode < 500) return styles.badgeOrange
    return styles.badgeRed
  }

  const getChangeType = (type: string) => {
    switch (type) {
      case 'added':
        return { class: styles.changeItemAdded, icon: '➕' }
      case 'modified':
        return { class: styles.changeItemModified, icon: '✏️' }
      case 'removed':
        return { class: styles.changeItemRemoved, icon: '❌' }
      default:
        return { class: styles.changeItem, icon: '•' }
    }
  }

  return (
    <>
      {/* Overlay */}
      <div
        className={`${styles.overlay} ${isClosing ? styles.overlayClosing : ''}`}
        onClick={handleClose}
      />

      {/* Slide Panel */}
      <div className={`${styles.modal} ${isClosing ? styles.modalClosing : ''}`}>
        {/* Close button */}
        <button
          onClick={handleClose}
          className={styles.closeButtonTop}
          title="Close"
        >
          ✕
        </button>

        <div className={styles.content}>
          {/* Basic Info */}
          <div className={styles.section}>
            <div className={styles.grid}>
              <div className={styles.gridItem}>
                <label className={styles.gridLabel}>Action</label>
                <span className={`${styles.infoBadge} ${getActionColor(log.action)}`}>
                  {log.action}
                </span>
              </div>
              <div className={styles.gridItem}>
                <label className={styles.gridLabel}>Status Code</label>
                <span className={`${styles.infoBadge} ${getStatusColor(log.status_code)}`}>
                  {log.status_code}
                </span>
              </div>
              <div className={styles.gridItem}>
                <label className={styles.gridLabel}>Resource</label>
                <p className={styles.gridValue}>
                  {log.resource_type} {log.resource_id && `#${log.resource_id}`}
                </p>
              </div>
              <div className={styles.gridItem}>
                <label className={styles.gridLabel}>Time</label>
                <p className={styles.gridValue}>{formatDate(log.created_at)}</p>
              </div>
            </div>
          </div>

          {/* User & Device Info */}
          <div className={styles.infoBox}>
            <h3 className={styles.sectionTitle}>User & Device Information</h3>
            <div className={styles.grid}>
              <div className={styles.gridItem}>
                <label className={styles.gridLabel}>Username</label>
                <p className={styles.gridValue}>{log.username}</p>
              </div>
              <div className={styles.gridItem}>
                <label className={styles.gridLabel}>Role</label>
                <p className={styles.gridValue}>{log.user_role || 'N/A'}</p>
              </div>
              <div className={styles.gridItem}>
                <label className={styles.gridLabel}>Device Type</label>
                <p className={styles.gridValue}>{log.device_type}</p>
              </div>
              <div className={styles.gridItem}>
                <label className={styles.gridLabel}>IP Address</label>
                <p className={styles.gridValue}>{log.ip_address}</p>
              </div>
              <div className={`${styles.gridItem} ${styles.gridColSpan2}`} style={{ gridColumn: '1 / -1' }}>
                <label className={styles.gridLabel}>Endpoint</label>
                <p className={styles.gridValue}>{log.endpoint}</p>
              </div>
              <div className={`${styles.gridItem} ${styles.gridColSpan2}`} style={{ gridColumn: '1 / -1' }}>
                <label className={styles.gridLabel}>User Agent</label>
                <p className={styles.gridValue}>{log.user_agent}</p>
              </div>
            </div>
          </div>

          {/* Changes Summary */}
          {log.changes && Object.keys(log.changes).length > 0 && (
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>Changes Summary</h3>
              {Object.entries(log.changes).map(([field, change]: [string, any]) => {
                const { class: changeClass, icon } = getChangeType(change.type)
                return (
                  <div key={field} className={changeClass}>
                    <div className={styles.changeHeader}>
                      <span className={styles.changeIcon}>{icon}</span>
                      <p className={styles.changeTitle}>{field}</p>
                    </div>
                    <div className={styles.changeContent}>
                      <div className={styles.changeValueWrapper}>
                        <label className={styles.changeValueLabel}>Old Value:</label>
                        {typeof change.old === 'object' && change.old !== null ? (
                          <pre className={styles.changeValueJson}>
                            {JSON.stringify(change.old, null, 2)}
                          </pre>
                        ) : (
                          <p className={styles.changeValueContent}>
                            {change.old !== null && change.old !== undefined ? JSON.stringify(change.old) : '(empty)'}
                          </p>
                        )}
                      </div>
                      <div className={styles.changeValueWrapper}>
                        <label className={styles.changeValueLabel}>New Value:</label>
                        {typeof change.new === 'object' && change.new !== null ? (
                          <pre className={styles.changeValueJson}>
                            {JSON.stringify(change.new, null, 2)}
                          </pre>
                        ) : (
                          <p className={styles.changeValueContent}>
                            {change.new !== null && change.new !== undefined ? JSON.stringify(change.new) : '(empty)'}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Old Data */}
          {log.old_data && (
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>Old Data</h3>
              <pre className={styles.codeBlock}>{formatJson(log.old_data)}</pre>
            </div>
          )}

          {/* New Data */}
          {log.new_data && (
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>New Data</h3>
              <pre className={styles.codeBlock}>{formatJson(log.new_data)}</pre>
            </div>
          )}

          {/* Error Message */}
          {log.error_message && (
            <div className={styles.errorBox}>
              <h3 className={styles.errorTitle}>Error</h3>
              <p className={styles.errorMessage}>{log.error_message}</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
