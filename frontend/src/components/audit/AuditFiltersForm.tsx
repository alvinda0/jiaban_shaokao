import { useState } from 'react'
import { AuditFilters } from '@/services/audit.service'
import styles from './AuditFiltersForm.module.css'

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
    <div className={styles.container}>
      <div
        className={styles.header}
        onClick={() => setExpanded(!expanded)}
      >
        <div className={styles.headerContent}>
          <span className={styles.headerIcon}>🔍</span>
          <h3 className={styles.headerTitle}>Filters</h3>
          {hasActiveFilters && (
            <span className={styles.activeBadge}>
              Active
            </span>
          )}
        </div>
        <span className={`${styles.expandIcon} ${expanded ? styles.expanded : ''}`}>
          ▼
        </span>
      </div>

      <div className={`${styles.content} ${expanded ? styles.expanded : ''}`}>
        <div className={styles.grid}>
          {/* Username/Customer Filter */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Username
            </label>
            <input
              type="text"
              placeholder="e.g., customer, john_doe"
              value={filters.username || ''}
              onChange={(e) => handleInputChange('username', e.target.value)}
              className={styles.input}
            />
          </div>

          {/* Action Filter */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Action
            </label>
            <select
              value={filters.action || ''}
              onChange={(e) => handleActionChange(e.target.value)}
              className={styles.select}
            >
              <option value="">All Actions</option>
              <option value="POST">Create (POST)</option>
              <option value="PUT">Update (PUT)</option>
              <option value="PATCH">Patch (PATCH)</option>
              <option value="DELETE">Delete (DELETE)</option>
            </select>
          </div>

          {/* Resource Type Filter */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Resource Type
            </label>
            <input
              type="text"
              placeholder="e.g., orders, products"
              value={filters.resourceType || ''}
              onChange={(e) => handleResourceTypeChange(e.target.value)}
              className={styles.input}
            />
          </div>

          {/* IP Address Filter */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              IP Address
            </label>
            <input
              type="text"
              placeholder="e.g., 192.168.1.100"
              value={filters.ipAddress || ''}
              onChange={(e) => handleInputChange('ipAddress', e.target.value)}
              className={styles.input}
            />
          </div>

          {/* Sort By */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Sort By
            </label>
            <select
              value={filters.sort || 'created_at'}
              onChange={(e) => handleSortChange(e.target.value)}
              className={styles.select}
            >
              <option value="created_at">Date</option>
              <option value="user_id">User</option>
              <option value="action">Action</option>
              <option value="resource_type">Resource</option>
            </select>
          </div>

          {/* Order */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Order
            </label>
            <select
              value={filters.order || 'DESC'}
              onChange={(e) => handleOrderChange(e.target.value as 'ASC' | 'DESC')}
              className={styles.select}
            >
              <option value="DESC">Newest First</option>
              <option value="ASC">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Clear Filters Button */}
        {hasActiveFilters && (
          <div className={styles.buttonContainer}>
            <button
              onClick={clearFilters}
              className={styles.clearButton}
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
