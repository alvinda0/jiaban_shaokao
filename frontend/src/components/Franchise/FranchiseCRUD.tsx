import React, { useState, useCallback } from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';
import FranchiseProductForm from '@/components/Franchise/FranchiseProductForm';
import FranchiseOrderCRUD from '@/components/Franchise/FranchiseOrderCRUD';

export const FranchiseCRUD: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'products' | 'orders'>('products');
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleError = useCallback((error: string) => {
    setNotification({ type: 'error', message: error });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  const handleSuccess = useCallback(() => {
    setNotification({ type: 'success', message: 'Operation successful' });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#111827' }}>Franchise Management</h2>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid #d1d5db' }}>
        <button
          onClick={() => setActiveTab('products')}
          style={{
            padding: '0.75rem 1.5rem',
            fontSize: '0.875rem',
            fontWeight: 500,
            border: 'none',
            backgroundColor: 'transparent',
            cursor: 'pointer',
            borderBottom: activeTab === 'products' ? '2px solid #3b82f6' : 'none',
            color: activeTab === 'products' ? '#3b82f6' : '#6b7280',
            transition: 'all 0.2s'
          }}
        >
          Products
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          style={{
            padding: '0.75rem 1.5rem',
            fontSize: '0.875rem',
            fontWeight: 500,
            border: 'none',
            backgroundColor: 'transparent',
            cursor: 'pointer',
            borderBottom: activeTab === 'orders' ? '2px solid #3b82f6' : 'none',
            color: activeTab === 'orders' ? '#3b82f6' : '#6b7280',
            transition: 'all 0.2s'
          }}
        >
          Orders
        </button>
      </div>

      {/* Notification */}
      {notification && (
        <div style={{
          padding: '1rem',
          borderRadius: '0.375rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          backgroundColor: notification.type === 'success' ? '#dcfce7' : '#fee2e2',
          color: notification.type === 'success' ? '#166534' : '#991b1b',
          border: `1px solid ${notification.type === 'success' ? '#bbf7d0' : '#fecaca'}`
        }}>
          {notification.type === 'success' ? (
            <CheckCircle size={20} />
          ) : (
            <AlertCircle size={20} />
          )}
          <p>{notification.message}</p>
        </div>
      )}

      {/* Tab Content */}
      <div>
        {activeTab === 'products' && (
          <FranchiseProductForm
            onError={handleError}
            onSuccess={handleSuccess}
          />
        )}

        {activeTab === 'orders' && (
          <FranchiseOrderCRUD />
        )}
      </div>
    </div>
  );
};

export default FranchiseCRUD;
