import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import franchiseOrderService, { FranchiseOrder } from '@/services/franchiseOrderService';

interface FranchiseOrderModalProps {
  storeId: string;
  order?: FranchiseOrder | null;
  onClose: () => void;
  onError?: (error: string) => void;
}

export const FranchiseOrderModal: React.FC<FranchiseOrderModalProps> = ({
  storeId,
  order,
  onClose,
  onError
}) => {
  const [orderData, setOrderData] = useState<FranchiseOrder | null>(null);

  useEffect(() => {
    if (order && order.id) {
      loadOrderDetail(order.id);
    }
  }, [order]);

  const loadOrderDetail = async (orderId: number) => {
    try {
      const response = await franchiseOrderService.getOrderById(storeId, orderId);
      setOrderData(response.data.data);
    } catch (error: any) {
      onError?.(error.response?.data?.message || 'Failed to load order details');
    }
  };

  if (!orderData) {
    return null;
  }

  const formatCurrency = (amount: number): string => {
    const safeAmount = typeof amount === 'number' && !isNaN(amount) ? amount : 0;
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(safeAmount);
  };

  return (
    <div
      onClick={onClose}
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
      <div
        onClick={e => e.stopPropagation()}
        style={{
          backgroundColor: 'white',
          borderRadius: '0.75rem',
          boxShadow: '0 20px 25px rgba(0, 0, 0, 0.15)',
          maxWidth: '600px',
          width: '90%',
          maxHeight: '90vh',
          padding: '2rem',
          position: 'relative',
          overflow: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem'
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: '#6b7280',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <X size={24} />
        </button>

        {/* Header */}
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#111827', margin: 0 }}>
            {orderData.orderNumber}
          </h2>
          <p style={{ fontSize: '0.875rem', color: '#ef4444', marginTop: '0.5rem', margin: '0.5rem 0 0 0', fontWeight: 500 }}>
            {orderData.orderDate ? new Date(orderData.orderDate).toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
          </p>
        </div>

        {/* INFORMASI PESANAN */}
        <div>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#111827', textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 1rem 0' }}>
            Informasi Pesanan
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1.5rem' }}>
            <div>
              <p style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 500, marginBottom: '0.25rem' }}>Status Pesanan</p>
              <span
                style={{
                  display: 'inline-block',
                  padding: '0.5rem 1rem',
                  borderRadius: '0.375rem',
                  fontSize: '0.875rem',
                  fontWeight: 700,
                  backgroundColor: orderData.status === 'paid' ? '#d1fae5' : '#fef3c7',
                  color: orderData.status === 'paid' ? '#065f46' : '#92400e'
                }}
              >
                {orderData.status === 'paid' ? 'BAYAR' : 'UTANG'}
              </span>
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 500, marginBottom: '0.25rem' }}>Total Qty</p>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                {(orderData.items || []).reduce((sum, item) => sum + (item.quantity || 0), 0)}
              </p>
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 500, marginBottom: '0.25rem' }}>Total Pesanan</p>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                {formatCurrency(orderData.totalAmount || 0)}
              </p>
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 500, marginBottom: '0.25rem' }}>PB1 %</p>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                {orderData.pb1_percentage}%
              </p>
            </div>
          </div>
        </div>

        {/* ITEM PESANAN */}
        <div>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#111827', textTransform: 'uppercase', letterSpacing: '0.5px', margin: '0 0 1rem 0' }}>
            Item Pesanan
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {!orderData.items || orderData.items.length === 0 ? (
              <p style={{ color: '#9ca3af', fontSize: '0.875rem' }}>Tidak ada item</p>
            ) : (
              orderData.items.map((item, index) => (
                <div
                  key={index}
                  style={{
                    padding: '1rem',
                    backgroundColor: '#f9fafb',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <div>
                      <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#111827', margin: 0 }}>
                        {item.productName}
                      </p>
                      <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0.25rem 0 0 0' }}>
                        Qty: {item.quantity}
                      </p>
                    </div>
                    <p style={{ fontSize: '0.875rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                      {formatCurrency(item.lineTotal || 0)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            padding: '0.875rem',
            backgroundColor: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '0.5rem',
            fontSize: '1rem',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'background-color 0.15s',
            marginTop: 'auto'
          }}
          onMouseOver={e => (e.currentTarget.style.backgroundColor = '#dc2626')}
          onMouseOut={e => (e.currentTarget.style.backgroundColor = '#ef4444')}
        >
          Tutup
        </button>
      </div>
    </div>
  );
};

export default FranchiseOrderModal;
