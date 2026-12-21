import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Save, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import franchiseProductService, { FranchiseProduct, PaginationMeta } from '@/services/franchiseService';
import { getStores } from '@/services/store.service';

interface Store {
  id: string;
  name: string;
}

interface FranchiseProductFormProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export const FranchiseProductForm: React.FC<FranchiseProductFormProps> = ({
  onSuccess,
  onError
}) => {
  const { currentStoreId, user } = useAuthStore();
  const [products, setProducts] = useState<FranchiseProduct[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false
  });
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedStoreId, setSelectedStoreId] = useState<string>(currentStoreId || '');
  const [searchTerm, setSearchTerm] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [isSuperuser, setIsSuperuser] = useState(false);
  const [formData, setFormData] = useState<FranchiseProduct>({
    productName: '',
    price: null as any
  });

  // Load stores and products on mount
  useEffect(() => {
    loadStores();
    // Check if user is superuser
    setIsSuperuser(user?.role === 'superuser');
  }, [user]);

  useEffect(() => {
    if (selectedStoreId) {
      loadProducts(1);
    }
  }, [selectedStoreId]);

  const loadStores = async () => {
    try {
      setLoading(true);
      const response = await getStores();
      
      // response is ApiResponse<Store[]>, so response.data is Store[]
      const storesList = Array.isArray(response?.data) ? response.data : [];
      setStores(storesList);
    } catch (error: any) {
      console.error('Error loading stores:', error);
      onError?.('Failed to load stores');
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async (page: number = 1) => {
    if (!selectedStoreId) return;
    try {
      setLoading(true);
      const response = await franchiseProductService.getProducts(selectedStoreId, {
        page,
        limit: pageSize,
        search: searchTerm
      });
      setProducts(response.data.data || []);
      setPagination(response.data.pagination);
    } catch (error: any) {
      onError?.(error.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value
    }));
  };

  const handleAddNew = async () => {
    setFormData({
      productName: '',
      price: null as any
    });
    setEditingId(null);
    
    // Pastikan stores sudah ter-load sebelum membuka modal
    if (stores.length === 0) {
      await loadStores();
    }
    
    setShowModal(true);
  };

  const handleEdit = (product: FranchiseProduct) => {
    setFormData(product);
    setEditingId(product.id || null);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({
      productName: '',
      price: null as any
    });
  };

  const handleSave = async () => {
    if (!selectedStoreId) {
      onError?.('Please select a store first');
      return;
    }
    try {
      if (!formData.productName || formData.price === undefined || formData.price === null) {
        onError?.('Product name and price are required');
        return;
      }

      setLoading(true);

      // Payload hanya berisi productName dan price
      // storeId sudah ada di URL path, jadi tidak perlu di-payload
      const payload = {
        productName: formData.productName,
        price: formData.price
      };

      if (editingId) {
        await franchiseProductService.updateProduct(selectedStoreId, editingId, payload);
      } else {
        await franchiseProductService.createProduct(selectedStoreId, payload);
      }

      handleCloseModal();
      await loadProducts(1); // Reset to first page after save
      onSuccess?.();
    } catch (error: any) {
      onError?.(error.response?.data?.message || 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (productId: number) => {
    if (!selectedStoreId) return;
    if (!window.confirm('Are you sure you want to delete this product?')) return;

    try {
      setLoading(true);
      await franchiseProductService.deleteProduct(selectedStoreId, productId);
      // If current page has only 1 item and we delete it, go back to previous page
      if (products.length === 1 && pagination.hasPrevPage) {
        await loadProducts(pagination.page - 1);
      } else {
        await loadProducts(pagination.page);
      }
      onSuccess?.();
    } catch (error: any) {
      onError?.(error.response?.data?.message || 'Failed to delete product');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    loadProducts(1); // Reset to first page on search
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSize = parseInt(e.target.value);
    setPageSize(newSize);
    // Will trigger reload via useEffect
  };

  useEffect(() => {
    if (selectedStoreId && pageSize !== 10) {
      loadProducts(1);
    }
  }, [pageSize]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Products</h3>
        {isSuperuser && (
          <button
            onClick={handleAddNew}
            disabled={loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1rem',
              backgroundColor: '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: '0.375rem',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.5 : 1
            }}
          >
            <Plus size={18} />
            Add Product
          </button>
        )}
        {!isSuperuser && (
          <div style={{ fontSize: '0.75rem', color: '#9ca3af', fontStyle: 'italic' }}>
            Read-only (superuser only can edit)
          </div>
        )}
      </div>

      {/* Store Selector & Search */}
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: 1 }}>
          <label style={{ fontSize: '0.875rem', fontWeight: 500, whiteSpace: 'nowrap' }}>Store:</label>
          <select
            value={selectedStoreId}
            onChange={e => setSelectedStoreId(e.target.value)}
            disabled={loading}
            style={{
              padding: '0.5rem 0.75rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.5 : 1
            }}
          >
            <option value="">-- Select Store --</option>
            {stores.map(store => (
              <option key={store.id} value={store.id}>
                {store.name}
              </option>
            ))}
          </select>
        </div>

        {/* Search Input */}
        <div style={{ display: 'flex', gap: '0.5rem', flex: 1 }}>
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && handleSearch()}
            disabled={loading || !selectedStoreId}
            style={{
              flex: 1,
              padding: '0.5rem 0.75rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              opacity: loading || !selectedStoreId ? 0.5 : 1
            }}
          />
          <button
            onClick={handleSearch}
            disabled={loading || !selectedStoreId}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: '#6b7280',
              color: 'white',
              border: 'none',
              borderRadius: '0.375rem',
              cursor: loading || !selectedStoreId ? 'not-allowed' : 'pointer',
              fontSize: '0.875rem',
              opacity: loading || !selectedStoreId ? 0.5 : 1
            }}
          >
            Search
          </button>
        </div>
      </div>

      {/* Modal Backdrop */}
      {showModal && (
        <div
          onClick={handleCloseModal}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          {/* Modal Content */}
          <div
            onClick={e => e.stopPropagation()}
            style={{
              backgroundColor: 'white',
              borderRadius: '0.5rem',
              boxShadow: '0 20px 25px rgba(0, 0, 0, 0.15)',
              maxWidth: '500px',
              width: '90%',
              padding: '2rem',
              position: 'relative'
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                onClick={handleCloseModal}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#6b7280'
                }}
              >
                <X size={24} />
              </button>
            </div>

            {/* Form Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
              {/* Product Name */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem', color: '#374151' }}>
                  Product Name *
                </label>
                <input
                  type="text"
                  name="productName"
                  value={formData.productName}
                  onChange={handleInputChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit'
                  }}
                  placeholder="e.g., Ceker Tanpa Tulang"
                />
              </div>

              {/* Price */}
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem', color: '#374151' }}>
                  Price *
                </label>
                <input
                  type="number"
                  name="price"
                  value={formData.price ?? ''}
                  onChange={handleInputChange}
                  step="0.01"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit'
                  }}
                  placeholder="e.g., 2723"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                onClick={handleCloseModal}
                disabled={loading}
                style={{
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#e5e7eb',
                  color: '#374151',
                  border: 'none',
                  borderRadius: '0.375rem',
                  fontWeight: 500,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.5 : 1
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={loading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#10b981',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.375rem',
                  fontWeight: 500,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.5 : 1
                }}
              >
                <Save size={18} />
                {editingId ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Products Table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #d1d5db' }}>
          <thead style={{ backgroundColor: '#f3f4f6' }}>
            <tr>
              <th style={{ border: '1px solid #d1d5db', padding: '0.75rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: 600 }}>ID</th>
              <th style={{ border: '1px solid #d1d5db', padding: '0.75rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: 600 }}>Product Name</th>
              <th style={{ border: '1px solid #d1d5db', padding: '0.75rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: 600 }}>Price</th>
              <th style={{ border: '1px solid #d1d5db', padding: '0.75rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: 600 }}>Store Name</th>
              <th style={{ border: '1px solid #d1d5db', padding: '0.75rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: 600 }}>Created At</th>
              <th style={{ border: '1px solid #d1d5db', padding: '0.75rem', textAlign: 'center', fontSize: '0.875rem', fontWeight: 600 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ border: '1px solid #d1d5db', padding: '1.5rem', textAlign: 'center', color: '#9ca3af' }}>
                  {loading ? 'Loading...' : 'No products yet'}
                </td>
              </tr>
            ) : (
              products.map(product => (
                <tr key={product.id} style={{ transition: 'background-color 0.15s' }}>
                  <td style={{ border: '1px solid #d1d5db', padding: '0.75rem', fontSize: '0.875rem' }}>{product.id}</td>
                  <td style={{ border: '1px solid #d1d5db', padding: '0.75rem', fontSize: '0.875rem' }}>{product.productName}</td>
                  <td style={{ border: '1px solid #d1d5db', padding: '0.75rem', fontSize: '0.875rem', textAlign: 'right' }}>
                    Rp{product.price.toLocaleString('id-ID')}
                  </td>
                  <td style={{ border: '1px solid #d1d5db', padding: '0.75rem', fontSize: '0.875rem' }}>{product.storeName || '-'}</td>
                  <td style={{ border: '1px solid #d1d5db', padding: '0.75rem', fontSize: '0.875rem' }}>
                    {product.createdAt ? new Date(product.createdAt).toLocaleDateString('id-ID') : '-'}
                  </td>
                  <td style={{ border: '1px solid #d1d5db', padding: '0.75rem', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                      {isSuperuser && (
                        <>
                          <button
                            onClick={() => handleEdit(product)}
                            disabled={loading}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#3b82f6',
                              cursor: loading ? 'not-allowed' : 'pointer',
                              opacity: loading ? 0.5 : 1,
                              display: 'flex',
                              alignItems: 'center'
                            }}
                            title="Edit"
                          >
                            <Edit size={18} />
                          </button>
                          <button
                            onClick={() => product.id && handleDelete(product.id)}
                            disabled={loading}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#ef4444',
                              cursor: loading ? 'not-allowed' : 'pointer',
                              opacity: loading ? 0.5 : 1,
                              display: 'flex',
                              alignItems: 'center'
                            }}
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>
                        </>
                      )}
                      {!isSuperuser && (
                        <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>-</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {pagination.total > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', backgroundColor: '#f9fafb', borderRadius: '0.375rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
            <div>
              Showing <strong>{((pagination.page - 1) * pagination.limit) + 1}</strong> to <strong>{Math.min(pagination.page * pagination.limit, pagination.total)}</strong> of <strong>{pagination.total}</strong> products
            </div>
            <select
              value={pageSize}
              onChange={handlePageSizeChange}
              disabled={loading}
              style={{
                padding: '0.25rem 0.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.25rem',
                fontSize: '0.875rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.5 : 1
              }}
            >
              <option value={5}>5 per page</option>
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => loadProducts(pagination.page - 1)}
              disabled={loading || !pagination.hasPrevPage}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.5rem 0.75rem',
                backgroundColor: pagination.hasPrevPage ? '#3b82f6' : '#d1d5db',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: pagination.hasPrevPage && !loading ? 'pointer' : 'not-allowed',
                fontSize: '0.875rem',
                opacity: pagination.hasPrevPage && !loading ? 1 : 0.5
              }}
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.75rem' }}>
              {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                let pageNum;
                if (pagination.totalPages <= 5) {
                  pageNum = i + 1;
                } else if (pagination.page <= 3) {
                  pageNum = i + 1;
                } else if (pagination.page >= pagination.totalPages - 2) {
                  pageNum = pagination.totalPages - 4 + i;
                } else {
                  pageNum = pagination.page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => loadProducts(pageNum)}
                    disabled={loading}
                    style={{
                      minWidth: '2rem',
                      padding: '0.5rem',
                      backgroundColor: pageNum === pagination.page ? '#3b82f6' : '#e5e7eb',
                      color: pageNum === pagination.page ? 'white' : '#374151',
                      border: 'none',
                      borderRadius: '0.375rem',
                      cursor: loading ? 'not-allowed' : 'pointer',
                      fontSize: '0.875rem',
                      fontWeight: pageNum === pagination.page ? 600 : 400,
                      opacity: loading ? 0.5 : 1
                    }}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => loadProducts(pagination.page + 1)}
              disabled={loading || !pagination.hasNextPage}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0.5rem 0.75rem',
                backgroundColor: pagination.hasNextPage ? '#3b82f6' : '#d1d5db',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: pagination.hasNextPage && !loading ? 'pointer' : 'not-allowed',
                fontSize: '0.875rem',
                opacity: pagination.hasNextPage && !loading ? 1 : 0.5
              }}
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FranchiseProductForm;
