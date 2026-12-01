import { useState } from 'react'
import { AuditFilters } from '@/services/audit.service'

interface AuditFiltersFormProps {
  filters: AuditFilters
  onFilterChange: (filters: Partial<AuditFilters>) => void
}

export default function AuditFiltersForm({
  filters,
  onFilterChange,
}: AuditFiltersFormProps) {
  const [expanded, setExpanded] = useState(false)

  const handleInputChange = (key: string, value: string) => {
    onFilterChange({
      [key]: value || undefined,
    })
  }

  const handleActionChange = (action: string) => {
    onFilterChange({
      action: action || undefined,
    })
  }

  const handleResourceTypeChange = (resourceType: string) => {
    onFilterChange({
      resourceType: resourceType || undefined,
    })
  }

  const handleSortChange = (sort: string) => {
    onFilterChange({
      sort,
    })
  }

  const handleOrderChange = (order: 'ASC' | 'DESC') => {
    onFilterChange({
      order,
    })
  }

  const clearFilters = () => {
    onFilterChange({
      userId: undefined,
      username: undefined,
      action: undefined,
      resourceType: undefined,
      ipAddress: undefined,
    })
  }

  const hasActiveFilters =
    filters.userId ||
    filters.username ||
    filters.action ||
    filters.resourceType ||
    filters.ipAddress

  return (
    <div className="bg-white rounded-lg shadow mb-6">
      <div
        className="px-6 py-4 border-b border-gray-200 cursor-pointer flex justify-between items-center"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          <span className="text-lg">🔍</span>
          <h3 className="font-semibold text-gray-900">Filters</h3>
          {hasActiveFilters && (
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
              Active
            </span>
          )}
        </div>
        <span className={`transform transition-transform ${expanded ? 'rotate-180' : ''}`}>
          ▼
        </span>
      </div>

      {expanded && (
        <div className="px-6 py-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Username/Customer Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Username
              </label>
              <input
                type="text"
                placeholder="e.g., customer, john_doe"
                value={filters.username || ''}
                onChange={(e) => handleInputChange('username', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Action Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Action
              </label>
              <select
                value={filters.action || ''}
                onChange={(e) => handleActionChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Actions</option>
                <option value="POST">Create (POST)</option>
                <option value="PUT">Update (PUT)</option>
                <option value="PATCH">Patch (PATCH)</option>
                <option value="DELETE">Delete (DELETE)</option>
              </select>
            </div>

            {/* Resource Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Resource Type
              </label>
              <input
                type="text"
                placeholder="e.g., orders, products"
                value={filters.resourceType || ''}
                onChange={(e) => handleResourceTypeChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* IP Address Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                IP Address
              </label>
              <input
                type="text"
                placeholder="e.g., 192.168.1.100"
                value={filters.ipAddress || ''}
                onChange={(e) => handleInputChange('ipAddress', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sort By
              </label>
              <select
                value={filters.sort || 'created_at'}
                onChange={(e) => handleSortChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="created_at">Date</option>
                <option value="user_id">User</option>
                <option value="action">Action</option>
                <option value="resource_type">Resource</option>
              </select>
            </div>

            {/* Order */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Order
              </label>
              <select
                value={filters.order || 'DESC'}
                onChange={(e) => handleOrderChange(e.target.value as 'ASC' | 'DESC')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="DESC">Newest First</option>
                <option value="ASC">Oldest First</option>
              </select>
            </div>
          </div>

          {/* Clear Filters Button */}
          {hasActiveFilters && (
            <div className="flex justify-end pt-2">
              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
