import React, { useState, useCallback } from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';
import FranchiseProductForm from '@/components/Franchise/FranchiseProductForm';

export const FranchiseCRUD: React.FC = () => {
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
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#111827' }}>Franchise Products</h2>
        <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#6b7280' }}>
          Manage franchise products and pricing
        </p>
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

      {/* Main Content */}
      <FranchiseProductForm
        onError={handleError}
        onSuccess={handleSuccess}
      />
    </div>
  );
};

export default FranchiseCRUD;
