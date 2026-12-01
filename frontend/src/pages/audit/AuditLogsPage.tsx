import { useState, useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import {
  getAuditLogs,
  getAuditStats,
  AuditLog,
  AuditStats,
  AuditFilters,
} from '@/services/audit.service'
import AuditLogsTable from '@/components/audit/AuditLogsTable'
import AuditStatsCard from '@/components/audit/AuditStatsCard'
import AuditFiltersForm from '@/components/audit/AuditFiltersForm'
import styles from './AuditLogsPage.module.css'

export default function AuditLogsPage() {
  const { user } = useAuthStore()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [stats, setStats] = useState<AuditStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<AuditFilters>({
    limit: 50,
    offset: 0,
    sort: 'created_at',
    order: 'DESC',
  })
  const [pagination, setPagination] = useState({
    total: 0,
    limit: 50,
    offset: 0,
    pages: 0,
  })

  // Check if user is owner or superuser
  if (!['owner', 'superuser'].includes(user?.role || user?.role_name || '')) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-red-50">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-red-600 mb-4">🔒 Access Denied</h1>
          <p className="text-gray-600 mb-4">
            Only owner or superuser can access the audit logs dashboard.
          </p>
          <p className="text-sm text-gray-500">Your current role: {user?.role || user?.role_name}</p>
        </div>
      </div>
    )
  }

  // Load audit logs
  const loadLogs = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await getAuditLogs(filters)
      setLogs(response.data)
      if (response.pagination) {
        setPagination(response.pagination)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audit logs')
    } finally {
      setLoading(false)
    }
  }

  // Load stats
  const loadStats = async () => {
    try {
      const data = await getAuditStats()
      setStats(data)
    } catch (err) {
      console.error('Failed to load stats:', err)
    }
  }

  // Load data on mount and when filters change
  useEffect(() => {
    loadLogs()
    loadStats()
  }, [filters])

  const handleFilterChange = (newFilters: AuditFilters) => {
    setFilters({
      ...filters,
      ...newFilters,
      offset: 0, // Reset offset when filters change
    })
  }

  const handlePageChange = (page: number) => {
    setFilters({
      ...filters,
      offset: (page - 1) * filters.limit!,
    })
  }

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.headerTitle}>🔍 Audit Logs</h1>
        <p className={styles.headerSubtitle}>Track all data changes and activities</p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className={styles.statsGrid}>
          <AuditStatsCard
            title="Total Logs"
            value={stats.stats.total}
            icon="📊"
            color="blue"
          />
          <AuditStatsCard
            title="Unique Users"
            value={stats.stats.uniqueUsers}
            icon="👥"
            color="green"
          />
          <AuditStatsCard
            title="Unique IPs"
            value={stats.stats.uniqueIps}
            icon="🌐"
            color="purple"
          />
          <AuditStatsCard
            title="Total Creates"
            value={stats.stats.actions.post}
            icon="➕"
            color="emerald"
          />
          <AuditStatsCard
            title="Total Errors"
            value={stats.stats.errors}
            icon="⚠️"
            color="red"
          />
        </div>
      )}

      {/* Filters */}
      <AuditFiltersForm
        filters={filters}
        onFilterChange={handleFilterChange}
      />

      {/* Error Message */}
      {error && (
        <div className={styles.errorMessage}>
          {error}
        </div>
      )}

      {/* Logs Table */}
      <AuditLogsTable
        logs={logs}
        loading={loading}
        pagination={pagination}
        onPageChange={handlePageChange}
        onRefresh={loadLogs}
      />

      {/* Top Users & Resources */}
      {stats && (
        <div className={styles.topSectionsGrid}>
          {/* Top Users */}
          <div className={styles.topSection}>
            <div className={styles.topSectionHeader}>
              <h3 className={styles.topSectionTitle}>👥 Top Users (Last 7 days)</h3>
            </div>
            <div className={styles.topSectionList}>
              {stats.topUsers && stats.topUsers.length > 0 ? (
                stats.topUsers.map((user) => (
                  <div
                    key={user.user_id}
                    className={styles.topSectionItem}
                    onClick={() =>
                      handleFilterChange({
                        userId: user.user_id,
                        offset: 0,
                      })
                    }
                  >
                    <div className={styles.topSectionItemContent}>
                      <p className={styles.topSectionItemName}>{user.username}</p>
                      <p className={styles.topSectionItemRole}>{user.user_role}</p>
                    </div>
                    <span className={styles.topSectionItemBadge}>
                      {user.action_count}
                    </span>
                  </div>
                ))
              ) : (
                <div className={styles.emptyState}>No user data available</div>
              )}
            </div>
          </div>

          {/* Top Resources */}
          <div className={styles.topSection}>
            <div className={styles.topSectionHeader}>
              <h3 className={styles.topSectionTitle}>📦 Top Resources (Last 7 days)</h3>
            </div>
            <div className={styles.topSectionList}>
              {stats.topResources && stats.topResources.length > 0 ? (
                stats.topResources.map((resource) => (
                  <div
                    key={resource.resource_type}
                    className={styles.topSectionItem}
                    onClick={() =>
                      handleFilterChange({
                        resourceType: resource.resource_type,
                        offset: 0,
                      })
                    }
                  >
                    <p className={styles.topSectionItemName}>
                      {resource.resource_type.charAt(0).toUpperCase() + resource.resource_type.slice(1)}
                    </p>
                    <span className={`${styles.topSectionItemBadge} ${styles.topSectionItemBadgePurple}`}>
                      {resource.change_count}
                    </span>
                  </div>
                ))
              ) : (
                <div className={styles.emptyState}>No resource data available</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
