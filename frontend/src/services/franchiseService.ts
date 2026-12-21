import api from '@/utils/axios'

export interface FranchiseProduct {
  id?: number;
  productName: string;
  price: number;
  storeId?: number;
  storeName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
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

const base = (storeId: string) => `/stores/${storeId}/franchise-products`

// Map database fields to TypeScript interface
const mapProduct = (dbProduct: any): FranchiseProduct => ({
  id: dbProduct.id,
  productName: dbProduct.product_name,
  price: typeof dbProduct.price === 'string' ? parseFloat(dbProduct.price) : dbProduct.price,
  storeId: dbProduct.store_id,
  storeName: dbProduct.store_name,
  createdAt: dbProduct.created_at,
  updatedAt: dbProduct.updated_at
});

class FranchiseProductService {
  // Get all products with pagination
  async getProducts(storeId: string, params?: PaginationParams) {
    const url = base(storeId);
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);

    const response = await api.get<any>(url, { params: Object.fromEntries(queryParams) });
    
    // Map the response data
    return {
      data: {
        ...response.data,
        data: response.data.data.map(mapProduct)
      }
    };
  }

  // Get product by ID
  async getProductById(storeId: string, productId: string | number) {
    const response = await api.get<any>(`${base(storeId)}/${productId}`);
    return {
      data: {
        ...response.data,
        data: mapProduct(response.data.data)
      }
    };
  }

  // Create product
  async createProduct(storeId: string, productData: FranchiseProduct) {
    const response = await api.post<any>(base(storeId), productData);
    return {
      data: {
        ...response.data,
        data: mapProduct(response.data.data)
      }
    };
  }

  // Update product
  async updateProduct(storeId: string, productId: string | number, updateData: Partial<FranchiseProduct>) {
    const response = await api.put<any>(`${base(storeId)}/${productId}`, updateData);
    return {
      data: {
        ...response.data,
        data: mapProduct(response.data.data)
      }
    };
  }

  // Delete product
  async deleteProduct(storeId: string, productId: string | number) {
    return api.delete(`${base(storeId)}/${productId}`);
  }

  // Bulk create products
  async bulkCreateProducts(storeId: string, products: FranchiseProduct[]) {
    const response = await api.post<any>(`${base(storeId)}/bulk`, { products });
    return {
      data: {
        ...response.data,
        data: response.data.data.map(mapProduct)
      }
    };
  }
}

export default new FranchiseProductService();
