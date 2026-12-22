import api from '@/utils/axios'

export interface FranchiseOrderItem {
  id?: number;
  orderId?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal?: number;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FranchiseOrder {
  id?: number;
  storeId?: string;
  orderNumber: string;
  status: 'unpaid' | 'paid';
  totalAmount?: number;
  paidAmount?: number;
  pb1_percentage?: number; // PB1 percentage (default 10%)
  orderDate?: string; // Date when order is for (YYYY-MM-DD)
  notes?: string;
  items?: FranchiseOrderItem[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  count: number;
  pagination: PaginationMeta;
}

const base = (storeId: string) => `/stores/${storeId}/franchise-orders`

// Map database fields to TypeScript interface
const mapOrder = (dbOrder: any): FranchiseOrder => ({
  id: dbOrder.id,
  storeId: dbOrder.store_id,
  orderNumber: dbOrder.order_number,
  status: dbOrder.status as 'unpaid' | 'paid',
  totalAmount: typeof dbOrder.total_amount === 'string' ? parseFloat(dbOrder.total_amount) : dbOrder.total_amount,
  paidAmount: typeof dbOrder.paid_amount === 'string' ? parseFloat(dbOrder.paid_amount) : dbOrder.paid_amount,
  pb1_percentage: typeof dbOrder.pb1_percentage === 'string' ? parseFloat(dbOrder.pb1_percentage) : dbOrder.pb1_percentage,
  orderDate: dbOrder.order_date,
  notes: dbOrder.notes,
  createdBy: dbOrder.created_by,
  createdAt: dbOrder.created_at,
  updatedAt: dbOrder.updated_at,
  items: dbOrder.items?.map((item: any) => ({
    id: item.id,
    orderId: item.order_id,
    productId: item.product_id,
    productName: item.product_name,
    quantity: item.quantity,
    unitPrice: typeof item.unit_price === 'string' ? parseFloat(item.unit_price) : item.unit_price,
    lineTotal: typeof item.line_total === 'string' ? parseFloat(item.line_total) : item.line_total,
    notes: item.notes,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  }))
});

class FranchiseOrderService {
  // Get all orders with pagination
  async getOrders(storeId: string, params?: PaginationParams) {
    const url = base(storeId);
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.status) queryParams.append('status', params.status);
    if (params?.search) queryParams.append('search', params.search);

    const response = await api.get<PaginatedResponse<any>>(url, { params: Object.fromEntries(queryParams) });
    
    // Map the response data
    return {
      data: {
        ...response.data,
        data: response.data.data.map(mapOrder)
      }
    };
  }

  // Get order by ID
  async getOrderById(storeId: string, orderId: number) {
    const response = await api.get<{ success: boolean; data: any }>(`${base(storeId)}/${orderId}`);
    return {
      data: {
        ...response.data,
        data: mapOrder(response.data.data)
      }
    };
  }

  // Create order
  async createOrder(storeId: string, orderData: FranchiseOrder) {
    const response = await api.post<{ success: boolean; message: string; data: any }>(base(storeId), {
      orderNumber: orderData.orderNumber,
      items: orderData.items,
      notes: orderData.notes,
      orderDate: orderData.orderDate
    });
    return {
      data: {
        ...response.data,
        data: mapOrder(response.data.data)
      }
    };
  }

  // Update order status
  async updateOrderStatus(storeId: string, orderId: number, status: string) {
    const response = await api.patch<{ success: boolean; message: string; data: any }>(
      `${base(storeId)}/${orderId}/status`,
      { status }
    );
    return {
      data: {
        ...response.data,
        data: mapOrder(response.data.data)
      }
    };
  }

  // Record payment
  async recordPayment(storeId: string, orderId: number, paidAmount: number) {
    const response = await api.post<{ success: boolean; message: string; data: any }>(
      `${base(storeId)}/${orderId}/payments`,
      { paidAmount }
    );
    return {
      data: {
        ...response.data,
        data: mapOrder(response.data.data)
      }
    };
  }

  // Update order
  async updateOrder(storeId: string, orderId: number, orderData: Partial<FranchiseOrder>) {
    const response = await api.put<{ success: boolean; message: string; data: any }>(
      `${base(storeId)}/${orderId}`,
      orderData
    );
    return {
      data: {
        ...response.data,
        data: mapOrder(response.data.data)
      }
    };
  }

  // Delete order
  async deleteOrder(storeId: string, orderId: number) {
    return api.delete<{ success: boolean; message: string }>(`${base(storeId)}/${orderId}`);
  }

  // Add item to order
  async addItemToOrder(storeId: string, orderId: number, item: FranchiseOrderItem) {
    return api.post<{ success: boolean; message: string; data: FranchiseOrderItem }>(
      `${base(storeId)}/${orderId}/items`,
      {
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        notes: item.notes
      }
    );
  }

  // Get orders for export with date and status filters
  async getOrdersForExport(storeId: string, params?: { 
    startDate?: string; 
    endDate?: string; 
    status?: string;
  }) {
    const url = `${base(storeId)}/export`;
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);
    if (params?.status) queryParams.append('status', params.status);

    const response = await api.get<{ success: boolean; data: any[] }>(url, { 
      params: Object.fromEntries(queryParams) 
    });
    
    return response.data;
  }

  // Remove item from order
  async removeItemFromOrder(storeId: string, orderId: number, itemId: number) {
    return api.delete<{ success: boolean; message: string }>(
      `${base(storeId)}/${orderId}/items/${itemId}`
    );
  }
}

export default new FranchiseOrderService();
