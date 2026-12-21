import React, { useState } from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';
import FranchiseOrderList from './FranchiseOrderList';

export const FranchiseOrderCRUD: React.FC = () => {
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSuccess = () => {
    setSuccessMessage('Operation completed successfully');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleError = (error: string) => {
    setErrorMessage(error);
    setTimeout(() => setErrorMessage(''), 5000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Success Message */}
      {successMessage && (
        <div style={{ display: 'flex', gap: '0.75rem', padding: '1rem', backgroundColor: '#d1fae5', borderRadius: '0.375rem', border: '1px solid #6ee7b7', alignItems: 'flex-start' }}>
          <CheckCircle size={20} style={{ color: '#059669', flexShrink: 0, marginTop: '0.125rem' }} />
          <div>
            <p style={{ fontSize: '0.875rem', fontWeight: 500, color: '#065f46' }}>{successMessage}</p>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div style={{ display: 'flex', gap: '0.75rem', padding: '1rem', backgroundColor: '#fee2e2', borderRadius: '0.375rem', border: '1px solid #fca5a5', alignItems: 'flex-start' }}>
          <AlertCircle size={20} style={{ color: '#dc2626', flexShrink: 0, marginTop: '0.125rem' }} />
          <div>
            <p style={{ fontSize: '0.875rem', fontWeight: 500, color: '#991b1b' }}>{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Main Content */}
      <FranchiseOrderList
        onSuccess={handleSuccess}
        onError={handleError}
      />
    </div>
  );
};

export default FranchiseOrderCRUD;
