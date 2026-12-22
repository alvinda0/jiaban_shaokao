import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import FranchiseCRUD from '@/components/Franchise/FranchiseCRUD';
import styles from './FranchiseManagement.module.css';

export const FranchiseManagement: React.FC = () => {
  const navigate = useNavigate();
  const { currentStoreId } = useAuthStore();

  if (!currentStoreId) {
    return (
      <div className={styles.emptyStateContainer}>
        <div className={styles.emptyStateContent}>
          <AlertCircle className={styles.emptyStateIcon} />
          <p className={styles.emptyStateText}>Please select a store first</p>
          <button
            onClick={() => navigate('/stores')}
            className={styles.emptyStateButton}
          >
            Go to Stores
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.franchiseContainer}>
      <FranchiseCRUD />
    </div>
  );
};

export default FranchiseManagement;
