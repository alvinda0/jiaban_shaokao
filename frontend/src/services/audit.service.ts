import { apiClient } from '@/config/api'

export interface AuditLog {
  id: number
  user_id: number | null
  username: string
  user_role: string | null
  action: 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  resource_type: string
  resource_id: number | null
  endpoint: string
  ip_address: string
  user_agent: string
  device_type: string
  old_data: Record<string, any> | null
  new_data: Record<string, any> | null
  changes: Record<string, any> | null
  status_code: number
  error_message: string | null
  created_at: string
}

export interface AuditStats {
  stats: {
    total: number
    uniqueUsers: number
    uniqueIps: number
    actions: {
      post: number
      put: number
      patch: number
      delete: number
    }
    errors: number
  }
  topUsers: Array<{
    user_id: number
    username: string
    user_role: string
    action_count: number
  }>
  topResources: Array<{
    resource_type: string
    change_count: number
  }>
}

export interface AuditFilters {
  userId?: number
  username?: string
  action?: string
  resourceType?: string
  ipAddress?: string
  limit?: number
  offset?: number
  sort?: string
  order?: 'ASC' | 'DESC'
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination?: {
    total: number
    limit: number
    offset: number
    pages: number
  }
}

// Get all audit logs
export const getAuditLogs = async (
  filters?: AuditFilters
): Promise<PaginatedResponse<AuditLog>> => {
  const params = new URLSearchParams()

  if (filters?.userId) params.append('userId', String(filters.userId))
  if (filters?.username) params.append('username', filters.username)
  if (filters?.action) params.append('action', filters.action)
  if (filters?.resourceType) params.append('resourceType', filters.resourceType)
  if (filters?.ipAddress) params.append('ipAddress', filters.ipAddress)
  if (filters?.limit) params.append('limit', String(filters.limit))
  if (filters?.offset) params.append('offset', String(filters.offset))
  if (filters?.sort) params.append('sort', filters.sort)
  if (filters?.order) params.append('order', filters.order)

  const response = await apiClient.get<PaginatedResponse<AuditLog>>(
    `/audit-logs?${params.toString()}`
  )
  return response.data
}

// Get audit logs by user
export const getAuditLogsByUser = async (
  userId: number,
  limit = 50,
  offset = 0
): Promise<PaginatedResponse<AuditLog>> => {
  const response = await apiClient.get<PaginatedResponse<AuditLog>>(
    `/audit-logs/user/${userId}?limit=${limit}&offset=${offset}`
  )
  return response.data
}

// Get audit logs by resource
export const getAuditLogsByResource = async (
  resourceType: string,
  resourceId: number,
  limit = 50,
  offset = 0
): Promise<PaginatedResponse<AuditLog>> => {
  const response = await apiClient.get<PaginatedResponse<AuditLog>>(
    `/audit-logs/resource/${resourceType}/${resourceId}?limit=${limit}&offset=${offset}`
  )
  return response.data
}

// Get audit logs by IP
export const getAuditLogsByIp = async (
  ipAddress: string,
  limit = 50,
  offset = 0
): Promise<PaginatedResponse<AuditLog>> => {
  const response = await apiClient.get<PaginatedResponse<AuditLog>>(
    `/audit-logs/ip/${ipAddress}?limit=${limit}&offset=${offset}`
  )
  return response.data
}

// Get audit statistics
export const getAuditStats = async (): Promise<AuditStats> => {
  const response = await apiClient.get<AuditStats>('/audit-logs/stats')
  return response.data
}

// Delete audit log
export const deleteAuditLog = async (id: number): Promise<void> => {
  await apiClient.delete(`/audit-logs/${id}`)
}
