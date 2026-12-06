export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface User {
  id: string
  user_id?: string
  name: string
  email: string
  role?: string
  role_name?: string
  is_active: number
  created_at: string
  company_id?: string
  store_id?: string
  store?: {
    name: string
    address: string
    phone: string
    is_active: boolean
    logo_url: string
  } | null
  stores: StoreUser[]
}

export interface Store {
  id: string
  name: string
  logo: string | null
  logo_url?: string | null
  address: string | null
  phone: string | null
  is_active: number
  created_at: string
  updated_at: string
  timezone?: string
  company_id?: string | null
  company_name?: string | null
}

export interface StoreUser {
  store_id: string
  store_name: string
  store_role: string
}

export type TableType = 'reguler' | 'lantai2' | 'takeaway' | 'vvip' | string

export interface Table {
  id: string
  store_id: string
  number: string
  type: string // Changed from TableType to support custom types
  qr_token: string
  qr_url: string | null
  is_active: number
  created_at: string
  updated_at: string
}

export interface TablesGrouped {
  [key: string]: Table[] // Allow any string key for dynamic types
}

export interface TablesResponse {
  tables: Table[]
  grouped: TablesGrouped
}

// ── Menu public ──────────────────────────────────────────────
export interface MenuVariant {
  id: string
  name: string
  price: number
}

export interface MenuItem {
  id: string
  name: string
  description: string | null
  image: string | null
  variants: MenuVariant[]
}

export interface MenuResponse {
  store: {
    id: string
    name: string
    logo: string | null
    address: string | null
    phone: string | null
  }
  table: {
    id: string
    number: string
    type: TableType
  }
  menu: Record<string, MenuItem[]>
}
