import api from '@/utils/axios'
import type { ApiResponse } from '@/types'

export interface Company {
  id: string
  name: string
  slug: string
  description?: string
  logo_url?: string
  phone?: string
  email?: string
  address?: string
  city?: string
  province?: string
  postal_code?: string
  country?: string
  website?: string
  owner_id?: string
  owner_name?: string
  owner_email?: string
  is_active: boolean
  store_count: number
  member_count: number
  created_at?: string
  updated_at?: string
}

export interface CompanyMember {
  id: string
  user_id: string
  company_id: string
  role_name: string
  user_name: string
  email: string
  phone?: string
  assigned_by?: string
  created_at?: string
  updated_at?: string
}

const base = '/companies'

// Get all companies (superuser)
export const getCompanies = async (params?: {
  page?: number
  limit?: number
  search?: string
  is_active?: boolean
}) => {
  const res = await api.get<ApiResponse<Company[]>>(base, { params })
  return res.data
}

// Get my companies (owner)
export const getMyCompanies = async () => {
  const res = await api.get<ApiResponse<Company[]>>(`${base}/my-companies`)
  return res.data
}

// Get company by ID
export const getCompanyById = async (id: string) => {
  const res = await api.get<ApiResponse<Company>>(`${base}/${id}`)
  return res.data
}

// Create company
export const createCompany = async (data: Partial<Company>) => {
  const res = await api.post<ApiResponse<Company>>(base, data)
  return res.data
}

// Update company
export const updateCompany = async (id: string, data: Partial<Company>) => {
  const res = await api.put<ApiResponse<Company>>(`${base}/${id}`, data)
  return res.data
}

// Delete company
export const deleteCompany = async (id: string) => {
  const res = await api.delete<ApiResponse<null>>(`${base}/${id}`)
  return res.data
}

// Get company members
export const getCompanyMembers = async (id: string, params?: { role_name?: string }) => {
  const res = await api.get<ApiResponse<CompanyMember[]>>(`${base}/${id}/members`, { params })
  return res.data
}

// Add user to company
export const addUserToCompany = async (
  id: string,
  data: { user_id: string; role_name: string }
) => {
  const res = await api.post<ApiResponse<CompanyMember>>(`${base}/${id}/members`, data)
  return res.data
}

// Remove user from company
export const removeUserFromCompany = async (id: string, user_id: string) => {
  const res = await api.delete<ApiResponse<null>>(`${base}/${id}/members/${user_id}`)
  return res.data
}
