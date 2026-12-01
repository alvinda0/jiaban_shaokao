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
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Audit Logs</h1>
        <p className="text-gray-600">Track all data changes and activities</p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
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
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          {/* Top Users */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900">Top Users (Last 7 days)</h3>
            </div>
            <div className="divide-y">
              {stats.topUsers.map((user) => (
                <div
                  key={user.user_id}
                  className="px-6 py-3 hover:bg-gray-50 flex justify-between items-center cursor-pointer"
                  onClick={() =>
                    handleFilterChange({
                      userId: user.user_id,
                      offset: 0,
                    })
                  }
                >
                  <div>
                    <p className="font-medium text-gray-900">{user.username}</p>
                    <p className="text-sm text-gray-600">{user.user_role}</p>
                  </div>
                  <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
                    {user.action_count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Resources */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900">Top Resources (Last 7 days)</h3>
            </div>
            <div className="divide-y">
              {stats.topResources.map((resource) => (
                <div
                  key={resource.resource_type}
                  className="px-6 py-3 hover:bg-gray-50 flex justify-between items-center cursor-pointer"
                  onClick={() =>
                    handleFilterChange({
                      resourceType: resource.resource_type,
                      offset: 0,
                    })
                  }
                >
                  <p className="font-medium text-gray-900 capitalize">{resource.resource_type}</p>
                  <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-medium">
                    {resource.change_count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
