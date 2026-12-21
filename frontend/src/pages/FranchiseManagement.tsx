import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import FranchiseCRUD from '@/components/Franchise/FranchiseCRUD';

export const FranchiseManagement: React.FC = () => {
  const navigate = useNavigate();
  const { currentStoreId } = useAuthStore();

  if (!currentStoreId) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">Please select a store first</p>
          <button
            onClick={() => navigate('/stores')}
            className="mt-4 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
          >
            Go to Stores
          </button>
        </div>
      </div>
    );
  }

  return <FranchiseCRUD />;
};

export default FranchiseManagement;
