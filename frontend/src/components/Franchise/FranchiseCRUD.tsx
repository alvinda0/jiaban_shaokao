import React, { useState, useCallback } from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';
import FranchiseProductForm from '@/components/Franchise/FranchiseProductForm';
import FranchiseOrderCRUD from '@/components/Franchise/FranchiseOrderCRUD';
import styles from './FranchiseCRUD.module.css';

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
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h2 className={styles.title}>Franchise Management</h2>
      </div>

      {/* Tabs */}
      <div className={styles.tabsContainer}>
        <button
          onClick={() => setActiveTab('products')}
          className={`${styles.tab} ${activeTab === 'products' ? styles.tabActive : ''}`}
        >
          Products
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`${styles.tab} ${activeTab === 'orders' ? styles.tabActive : ''}`}
        >
          Orders
        </button>
      </div>

      {/* Notification */}
      {notification && (
        <div className={`${styles.notification} ${styles[`notification${notification.type === 'success' ? 'Success' : 'Error'}`]}`}>
          {notification.type === 'success' ? (
            <CheckCircle size={20} className={styles.notificationIcon} />
          ) : (
            <AlertCircle size={20} className={styles.notificationIcon} />
          )}
          <p className={styles.notificationText}>{notification.message}</p>
        </div>
      )}

      {/* Tab Content */}
      <div className={styles.tabContent}>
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
