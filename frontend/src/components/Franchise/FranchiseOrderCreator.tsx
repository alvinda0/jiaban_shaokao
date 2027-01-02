import React, { useState, useEffect } from 'react';
import { X, Search, Plus, Minus, Trash2, XCircle } from 'lucide-react';
import franchiseProductService, { FranchiseProduct } from '@/services/franchiseService';
import franchiseOrderService, { FranchiseOrderItem } from '@/services/franchiseOrderService';
import styles from './FranchiseOrderCreator.module.css';

interface FranchiseOrderCreatorProps {
  storeId: string;
  onClose: () => void;
  onSuccess: () => void;
  onError?: (error: string) => void;
}

interface CartItem extends FranchiseOrderItem {
  tempId?: string; // For local items without id
}

export const FranchiseOrderCreator: React.FC<FranchiseOrderCreatorProps> = ({
  storeId,
  onClose,
  onSuccess,
  onError
}) => {
  const [products, setProducts] = useState<FranchiseProduct[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(false);
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    // Only search if searchTerm has at least 2 characters
    if (searchTerm.trim().length >= 2) {
      loadProducts();
    } else if (searchTerm.trim().length === 0) {
      // Load all products when search is cleared
      loadProducts();
    }
  }, [storeId, searchTerm]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const response = await franchiseProductService.getProducts(storeId, { 
        page: 1, 
        limit: 100,
        search: searchTerm || undefined
      });
      setProducts(response.data.data || []);
    } catch (error: any) {
      onError?.(error.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  // Products are already filtered from server, no need for client-side filtering
  const filteredProducts = products;

  const handleAddToCart = (product: FranchiseProduct) => {
    const existingItem = cartItems.find(item => item.productId === product.id);

    if (existingItem) {
      // Increase quantity
      setCartItems(cartItems.map(item =>
        item.productId === product.id
          ? {
              ...item,
              quantity: (item.quantity || 1) + 1,
              lineTotal: ((item.quantity || 1) + 1) * (item.unitPrice || 0)
            }
          : item
      ));
    } else {
      // Add new item
      const newItem: CartItem = {
        tempId: `temp-${Date.now()}`,
        productId: product.id!,
        productName: product.productName,
        quantity: 1,
        unitPrice: product.price || 0,
        lineTotal: product.price || 0
      };
      setCartItems([...cartItems, newItem]);
    }
  };

  const handleQuantityChange = (tempId: string | number, change: number) => {
    setCartItems(cartItems.map(item => {
      if ((item.tempId === tempId || item.id === tempId) && item.quantity) {
        const newQty = Math.max(1, item.quantity + change);
        return {
          ...item,
          quantity: newQty,
          lineTotal: newQty * (item.unitPrice || 0)
        };
      }
      return item;
    }));
  };

  const handleRemoveFromCart = (tempId: string | number) => {
    setCartItems(cartItems.filter(item => item.tempId !== tempId && item.id !== tempId));
  };

  const handleCreateOrder = async () => {
    if (cartItems.length === 0) {
      onError?.('Add at least one item to the cart');
      return;
    }

    try {
      setLoading(true);

      // Generate order number
      const date = new Date();
      const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
      const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
      const orderNumber = `ORD-${dateStr}-${random}`;

      // Create order items (remove tempId)
      const orderItems = cartItems.map(({ tempId, ...item }) => item);

      await franchiseOrderService.createOrder(storeId, {
        orderNumber,
        items: orderItems as FranchiseOrderItem[],
        status: 'unpaid',
        totalAmount: 0, // Will be calculated on backend
        orderDate
      });

      onSuccess?.();
    } catch (error: any) {
      onError?.(error.response?.data?.message || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  const subtotal = cartItems.reduce((sum, item) => {
    const lineTotal = item.lineTotal || (item.quantity || 1) * (item.unitPrice || 0);
    return sum + (typeof lineTotal === 'number' ? lineTotal : 0);
  }, 0);

  const formatCurrency = (amount: number): string => {
    const safeAmount = typeof amount === 'number' && !isNaN(amount) ? amount : 0;
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(safeAmount);
  };

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.container} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>Create New Order</h2>
          <button
            onClick={onClose}
            className={styles.closeButton}
          >
            <X size={24} />
          </button>
        </div>

        {/* Order Date and Search in one row */}
        <div className={styles.headerControls}>
          <div className={styles.orderDateContainer}>
            <label className={styles.dateLabel}>Order Date:</label>
            <input
              type="date"
              value={orderDate}
              onChange={e => setOrderDate(e.target.value)}
              className={styles.dateInput}
            />
          </div>
          <div className={styles.searchContainerHeader}>
            <Search size={18} className={styles.searchIcon} />
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className={styles.searchInputHeader}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className={styles.clearSearchButton}
                  title="Clear search"
                >
                  <XCircle size={18} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className={styles.content}>
          {/* Left Side - Products */}
          <div className={styles.productsPanel}>
            {/* Category Tabs - Optional for now, can expand later */}
            <div className={styles.categoryTabs}>
              <button
                className={`${styles.categoryTab} ${selectedCategory === 'All' ? styles.active : ''}`}
                onClick={() => setSelectedCategory('All')}
              >
                All
              </button>
            </div>

            {/* Products List */}
            <div className={styles.productsList}>
              {filteredProducts.length === 0 ? (
                <div className={styles.empty}>
                  {loading ? 'Loading products...' : 'No products found'}
                </div>
              ) : (
                filteredProducts.map(product => (
                  <div key={product.id} className={styles.productItem}>
                    <div className={styles.productItemInfo}>
                      <div className={styles.productItemName}>{product.productName}</div>
                      <div className={styles.productItemPrice}>
                        {formatCurrency(product.price || 0)}
                      </div>
                    </div>
                    <button
                      onClick={() => handleAddToCart(product)}
                      disabled={loading}
                      className={styles.addProductButtonSmall}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right Side - Order Summary */}
          <div className={styles.summaryPanel}>
            {/* Order Header */}
            <div className={styles.summaryHeader}>
              <h3 className={styles.summaryTitle}>Order Summary</h3>
            </div>

            {/* Cart Items */}
            <div className={styles.cartItemsContainer}>
              {cartItems.length === 0 ? (
                <div className={styles.emptyCart}>
                  <p>No items in cart</p>
                </div>
              ) : (
                cartItems.map((item, index) => (
                  <div key={item.tempId || item.id || index} className={styles.cartItem}>
                    <div className={styles.cartItemInfo}>
                      <div className={styles.cartItemHeader}>
                        <h5 className={styles.cartItemName}>{item.productName}</h5>
                        <button
                          onClick={() => handleRemoveFromCart(item.tempId || item.id || index)}
                          className={styles.removeButton}
                          title="Remove"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <p className={styles.cartItemPrice}>
                        {formatCurrency(item.unitPrice || 0)}
                      </p>
                    </div>

                    <div className={styles.cartItemControls}>
                      <button
                        onClick={() => handleQuantityChange(item.tempId || item.id || index, -1)}
                        className={styles.qtyButton}
                        disabled={loading}
                      >
                        <Minus size={14} />
                      </button>
                      <input
                        type="number"
                        value={item.quantity || 1}
                        readOnly
                        className={styles.qtyInput}
                      />
                      <button
                        onClick={() => handleQuantityChange(item.tempId || item.id || index, 1)}
                        className={styles.qtyButton}
                        disabled={loading}
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div className={styles.cartItemTotal}>
                      {formatCurrency(item.lineTotal || 0)}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Summary Totals */}
            <div className={styles.summaryTotals}>
              <div className={styles.totalRow}>
                <span className={styles.totalLabel}>Subtotal:</span>
                <span className={styles.totalValue}>{formatCurrency(subtotal)}</span>
              </div>
              <div className={styles.totalRow}>
                <span className={styles.totalLabel}>Total:</span>
                <span className={styles.totalValueBold}>{formatCurrency(subtotal)}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className={styles.actions}>
              <button
                onClick={onClose}
                disabled={loading}
                className={styles.cancelButton}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateOrder}
                disabled={loading || cartItems.length === 0}
                className={styles.createButton}
              >
                {loading ? 'Creating...' : 'Create Order'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FranchiseOrderCreator;
