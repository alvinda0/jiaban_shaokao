import React, { useState, useEffect } from 'react';
import { Plus, Eye, CheckCircle, ChevronLeft, ChevronRight, FileDown } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import franchiseOrderService, { FranchiseOrder, PaginationMeta } from '@/services/franchiseOrderService';
import FranchiseOrderModal from './FranchiseOrderModal';
import FranchiseOrderCreator from './FranchiseOrderCreator';
import ExportOrdersModal from './ExportOrdersModal';
import styles from './FranchiseOrderList.module.css';

interface FranchiseOrderListProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export const FranchiseOrderList: React.FC<FranchiseOrderListProps> = ({
  onSuccess,
  onError
}) => {
  const { currentStoreId, user } = useAuthStore();
  const [orders, setOrders] = useState<FranchiseOrder[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false
  });
  const [loading, setLoading] = useState(false);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSuperuser, setIsSuperuser] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showCreator, setShowCreator] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<FranchiseOrder | null>(null);

  useEffect(() => {
    setIsSuperuser(user?.role === 'superuser');
  }, [user]);

  useEffect(() => {
    if (currentStoreId) {
      loadOrders(1);
    }
  }, [currentStoreId]);

  const loadOrders = async (page: number = 1) => {
    if (!currentStoreId) return;
    try {
      setLoading(true);
      const response = await franchiseOrderService.getOrders(currentStoreId, {
        page,
        limit: pageSize,
        status: statusFilter || undefined,
        search: searchTerm || undefined
      });
      setOrders(response.data.data || []);
      setPagination(response.data.pagination);
    } catch (error: any) {
      onError?.(error.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const handleViewOrder = (order: FranchiseOrder) => {
    setSelectedOrder(order);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedOrder(null);
  };

  const handleUpdateStatus = async (orderId: number, currentStatus: 'unpaid' | 'paid') => {
    if (!currentStoreId) return;
    
    const newStatus = currentStatus === 'unpaid' ? 'paid' : 'unpaid';
    
    try {
      setLoading(true);
      await franchiseOrderService.updateOrderStatus(currentStoreId, orderId, newStatus);
      await loadOrders(pagination.page);
      onSuccess?.();
    } catch (error: any) {
      onError?.(error.response?.data?.message || 'Failed to update order status');
    } finally {
      setLoading(false);
    }
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSize = parseInt(e.target.value);
    setPageSize(newSize);
  };

  const handleStatusFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setStatusFilter(e.target.value);
    if (currentStoreId) {
      loadOrders(1);
    }
  };

  const handleSearch = () => {
    if (currentStoreId) {
      loadOrders(1); // Reset to first page on search
    }
  };

  useEffect(() => {
    if (currentStoreId && pageSize !== 10) {
      loadOrders(1);
    }
  }, [pageSize]);

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  // const formatDate = (date: string): string => {
  //   return new Date(date).toLocaleDateString('id-ID', {
  //     year: 'numeric',
  //     month: 'short',
  //     day: 'numeric',
  //     hour: '2-digit',
  //     minute: '2-digit'
  //   });
  // };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {isSuperuser && (
            <button
              onClick={() => {
                setSelectedOrder(null);
                setShowCreator(true);
              }}
              disabled={loading}
              className={styles.newOrderButton}
            >
              <Plus size={18} />
              New Order
            </button>
          )}
          <button
            onClick={() => setShowExport(true)}
            disabled={loading || !currentStoreId}
            className={styles.newOrderButton}
            style={{ backgroundColor: '#8b5cf6' }}
          >
            <FileDown size={18} />
            Export Excel
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className={styles.filtersContainer}>
        {/* Search Input */}
        <div style={{ display: 'flex', gap: '0.5rem', flex: 1, minWidth: '300px' }}>
          <input
            type="text"
            placeholder="Search orders by number..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && handleSearch()}
            disabled={loading || !currentStoreId}
            style={{
              flex: 1,
              padding: '0.5rem 0.75rem',
              border: '1px solid #d1d5db',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              opacity: loading || !currentStoreId ? 0.5 : 1
            }}
          />
          <button
            onClick={handleSearch}
            disabled={loading || !currentStoreId}
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: '#6b7280',
              color: 'white',
              border: 'none',
              borderRadius: '0.375rem',
              cursor: loading || !currentStoreId ? 'not-allowed' : 'pointer',
              fontSize: '0.875rem',
              opacity: loading || !currentStoreId ? 0.5 : 1,
              fontWeight: 500
            }}
          >
            Search
          </button>
        </div>

        <div className={styles.filterGroup}>
          <label className={styles.label}>Status:</label>
          <select
            value={statusFilter}
            onChange={handleStatusFilterChange}
            disabled={loading || !currentStoreId}
            className={styles.select}
          >
            <option value="">All</option>
            <option value="unpaid">Unpaid (Utang)</option>
            <option value="paid">Paid (Sudah Bayar)</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead className={styles.thead}>
            <tr>
              <th className={styles.th}>Order #</th>
              <th className={styles.th}>Order Date</th>
              <th className={`${styles.th} ${styles.rightAlign}`}>Total</th>
              <th className={`${styles.th} ${styles.rightAlign}`}>Paid</th>
              <th className={`${styles.th} ${styles.rightAlign}`}>PB1 %</th>
              <th className={`${styles.th} ${styles.center}`}>Status</th>
              <th className={`${styles.th} ${styles.center}`}>Actions</th>
            </tr>
          </thead>
          <tbody className={styles.tbody}>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} className={styles.empty}>
                  {loading ? 'Loading...' : 'No orders found'}
                </td>
              </tr>
            ) : (
              orders.map(order => (
                <tr key={order.id}>
                  <td className={`${styles.td} ${styles.orderNumber}`}>
                    {order.orderNumber}
                  </td>
                  <td className={styles.td}>
                    {order.orderDate ? new Date(order.orderDate).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' }) : '-'}
                  </td>
                  <td className={`${styles.td} ${styles.rightAlign}`}>
                    {formatCurrency(order.totalAmount || 0)}
                  </td>
                  <td className={`${styles.td} ${styles.rightAlign}`}>
                    {formatCurrency(order.paidAmount || 0)}
                  </td>
                  <td className={`${styles.td} ${styles.rightAlign}`}>
                    {order.pb1_percentage}%
                  </td>
                  <td className={`${styles.td} ${styles.center}`}>
                    <span className={`${styles.statusBadge} ${order.status === 'paid' ? styles.statusPaid : styles.statusUnpaid}`}>
                      {order.status === 'paid' ? 'BAYAR' : 'UTANG'}
                    </span>
                  </td>
                  <td className={`${styles.td} ${styles.center}`}>
                    <div className={styles.actions}>
                      <button
                        onClick={() => handleViewOrder(order)}
                        disabled={loading}
                        className={styles.viewButton}
                        title="View"
                      >
                        <Eye size={18} />
                      </button>
                      {isSuperuser && order.status === 'unpaid' && (
                        <button
                          onClick={() => order.id && handleUpdateStatus(order.id, order.status)}
                          disabled={loading}
                          className={styles.statusButton}
                          title="Mark as Paid"
                        >
                          <CheckCircle size={18} />
                        </button>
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
        <div className={styles.paginationContainer}>
          <div className={styles.paginationInfo}>
            <div>
              Showing <strong>{((pagination.page - 1) * pagination.limit) + 1}</strong> to <strong>{Math.min(pagination.page * pagination.limit, pagination.total)}</strong> of <strong>{pagination.total}</strong> orders
            </div>
            <select
              value={pageSize}
              onChange={handlePageSizeChange}
              disabled={loading}
              className={styles.pageSizeSelect}
            >
              <option value={5}>5 per page</option>
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
            </select>
          </div>

          <div className={styles.paginationButtons}>
            <button
              onClick={() => loadOrders(pagination.page - 1)}
              disabled={loading || !pagination.hasPrevPage}
              className={`${styles.pageButton} ${styles.pageButtonPrimary}`}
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
                    onClick={() => loadOrders(pageNum)}
                    disabled={loading}
                    className={`${styles.pageNumber} ${pageNum === pagination.page ? styles.pageNumberActive : ''}`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => loadOrders(pagination.page + 1)}
              disabled={loading || !pagination.hasNextPage}
              className={`${styles.pageButton} ${styles.pageButtonPrimary}`}
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && currentStoreId && (
        <FranchiseOrderModal
          storeId={currentStoreId}
          order={selectedOrder}
          onClose={handleCloseModal}
          onError={onError}
        />
      )}

      {/* Order Creator (POS-style) */}
      {showCreator && currentStoreId && (
        <FranchiseOrderCreator
          storeId={currentStoreId}
          onClose={() => setShowCreator(false)}
          onSuccess={() => {
            setShowCreator(false);
            loadOrders(pagination.page);
            onSuccess?.();
          }}
          onError={onError}
        />
      )}

      {/* Export Modal */}
      {showExport && currentStoreId && (
        <ExportOrdersModal
          storeId={currentStoreId}
          onClose={() => setShowExport(false)}
          onError={onError}
        />
      )}
    </div>
  );
};

export default FranchiseOrderList;
