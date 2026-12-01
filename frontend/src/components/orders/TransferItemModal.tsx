import { Component, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Order, OrderItem } from '@/types/order';
import { transferOrderItem } from '@/services/order.service';
import * as orderService from '@/services/order.service';
import styles from './TransferItemModal.module.css';

interface TransferItemModalProps {
  isOpen: boolean;
  sourceOrder: Order;
  sourceOrderDetails: any;
  availableOrders: Order[];
  storeId: string;
  onClose: () => void;
  onSuccess: () => void;
}

/* ---------- Helpers ---------- */

const toArray = <T,>(v: any): T[] => (Array.isArray(v) ? v : []);

const toNumber = (v: any, fallback = 0): number => {
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : fallback;
};

const formatCurrency = (amount: any) => {
  return `Rp ${Math.round(toNumber(amount)).toLocaleString('id-ID')}`;
};

interface PreviewResult {
  newSubtotal: number;
  newDiscount: number;
  newSC: number;
  newPB1: number;
  scRate: number;
  pb1Rate: number;
  newGrandTotal: number;
}

function calculatePreview(details: any, itemTransferAmount: number, mode: 'subtract' | 'add'): PreviewResult {
  const currentSubtotal = toNumber(details?.subtotal);
  const newDiscount = toNumber(details?.discount_total);

  const taxes = toArray<any>(details?.taxes);
  const scTax = taxes.find((t) => t?.code === 'SC');
  const pb1Tax = taxes.find((t) => t?.code === 'PB1');
  const scRate = toNumber(scTax?.rate, 10);
  const pb1Rate = toNumber(pb1Tax?.rate, 11);

  const newSubtotal =
    mode === 'subtract'
      ? Math.max(0, currentSubtotal - itemTransferAmount)
      : currentSubtotal + itemTransferAmount;

  const afterDiscount = newSubtotal - newDiscount;
  const newSC = Math.round((afterDiscount * scRate) / 100);
  const newPB1 = Math.round(((afterDiscount + newSC) * pb1Rate) / 100);
  const newGrandTotal = newSubtotal - newDiscount + newSC + newPB1;

  return { newSubtotal, newDiscount, newSC, newPB1, scRate, pb1Rate, newGrandTotal };
}

/* ---------- Error Boundary (supaya tidak blank putih) ---------- */

class ModalErrorBoundary extends Component<
  { children: ReactNode; onClose: () => void },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('TransferItemModal crashed:', error);
  }

  render() {
    if (this.state.error) {
      return (
        <div className={styles.overlay} onClick={this.props.onClose}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.content}>
              <div className={styles.emptyState}>
                <p>Terjadi kesalahan saat menampilkan modal</p>
                <p className={styles.emptyHint}>{this.state.error.message}</p>
              </div>
            </div>
            <div className={styles.footer}>
              <button onClick={this.props.onClose} className={styles.cancelBtn}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ---------- Main component ---------- */

export function TransferItemModal(props: TransferItemModalProps) {
  return (
    <ModalErrorBoundary onClose={props.onClose}>
      <TransferItemModalInner {...props} />
    </ModalErrorBoundary>
  );
}

function TransferItemModalInner({
  isOpen,
  sourceOrder,
  sourceOrderDetails,
  availableOrders,
  storeId,
  onClose,
  onSuccess,
}: TransferItemModalProps) {
  const [selectedItemIds, setSelectedItemIds] = useState<Map<string, number>>(new Map()); // itemId -> qty
  const [selectedTargetOrderId, setSelectedTargetOrderId] = useState<string>('');
  const [selectedTargetOrderDetails, setSelectedTargetOrderDetails] = useState<any>(null);
  const [isLoadingTargetOrder, setIsLoadingTargetOrder] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!selectedTargetOrderId || !storeId) return;

    let cancelled = false;
    setSelectedTargetOrderDetails(null);
    setIsLoadingTargetOrder(true);

    orderService
      .getOrderDetailsAdmin(storeId, selectedTargetOrderId)
      .then((response: any) => {
        if (cancelled) return;
        setSelectedTargetOrderDetails(response?.data ?? null);
      })
      .catch((error: any) => {
        if (cancelled) return;
        console.error('Failed to load target order details:', error);
        toast.error('Gagal memuat detail pesanan tujuan');
      })
      .finally(() => {
        if (!cancelled) setIsLoadingTargetOrder(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedTargetOrderId, storeId]);

  const handleClose = () => {
    setSelectedItemIds(new Map());
    setSelectedTargetOrderId('');
    setSelectedTargetOrderDetails(null);
    onClose();
  };

  const handleToggleItem = (itemId: string) => {
    const newSelection = new Map(selectedItemIds);
    if (newSelection.has(itemId)) {
      newSelection.delete(itemId);
    } else {
      const item = availableItems.find((i) => i.id === itemId);
      if (item) {
        newSelection.set(itemId, 1); // Default qty = 1
      }
    }
    setSelectedItemIds(newSelection);
  };

  const handleUpdateItemQty = (itemId: string, qty: number) => {
    const newSelection = new Map(selectedItemIds);
    if (qty > 0) {
      newSelection.set(itemId, qty);
    }
    setSelectedItemIds(newSelection);
  };

  const handleSubmit = async () => {
    if (selectedItemIds.size === 0) {
      toast.error('Pilih minimal 1 item yang ingin dipindahkan');
      return;
    }

    if (!selectedTargetOrderId) {
      toast.error('Pilih pesanan tujuan');
      return;
    }

    setIsSubmitting(true);
    try {
      const items = Array.from(selectedItemIds.entries()).map(([item_id, qty]) => ({
        item_id,
        qty: qty > 0 ? qty : undefined,
      }));

      const response = await transferOrderItem(storeId, sourceOrder.id, {
        source_order_id: sourceOrder.id,
        target_order_id: selectedTargetOrderId,
        items,
      });

      if (!response.success) {
        throw new Error(response.message || 'Gagal memindahkan item');
      }

      toast.success(`${selectedItemIds.size} item berhasil dipindahkan`);
      onSuccess();
      handleClose();
    } catch (error: any) {
      console.error('Transfer items error:', error);
      toast.error(error.message || 'Gagal memindahkan item');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const availableItems = toArray<OrderItem>(sourceOrderDetails?.items).filter(
    (item) => item.status !== 'void'
  );
  const validTargetOrders = toArray<Order>(availableOrders).filter(
    (o) => o.id !== sourceOrder.id && (o.status === 'pending' || o.status === 'processing')
  );
  const selectedTargetOrder =
    selectedTargetOrderDetails || validTargetOrders.find((o) => o.id === selectedTargetOrderId);

  const submitDisabled = isSubmitting || selectedItemIds.size === 0 || !selectedTargetOrderId;

  // Calculate total transfer amount
  const totalTransferAmount = Array.from(selectedItemIds.entries()).reduce((sum, [itemId, qty]) => {
    const item = availableItems.find((i) => i.id === itemId);
    if (!item) return sum;
    const itemQty = toNumber(item.qty, 1) || 1;
    const itemTransferAmount = toNumber(item.line_total) * (qty / itemQty);
    return sum + itemTransferAmount;
  }, 0);

  /* ---------- Preview renderers ---------- */

  const renderPreviewBody = (
    details: any,
    mode: 'subtract' | 'add',
    loadingText: string
  ) => {
    if (!details) {
      return (
        <div style={{ textAlign: 'center', color: '#9CA3AF', padding: '16px' }}>{loadingText}</div>
      );
    }

    const itemTransferAmount = mode === 'subtract' ? totalTransferAmount : totalTransferAmount;
    const p = calculatePreview(details, itemTransferAmount, mode);

    return (
      <>
        <div className={styles.previewRow}>
          <span>Subtotal:</span>
          <span>{formatCurrency(p.newSubtotal)}</span>
        </div>
        {p.newSC > 0 && (
          <div className={styles.previewRow}>
            <span>SC ({p.scRate}%):</span>
            <span>{formatCurrency(p.newSC)}</span>
          </div>
        )}
        {p.newPB1 > 0 && (
          <div className={styles.previewRow}>
            <span>PB1 ({p.pb1Rate}%):</span>
            <span>{formatCurrency(p.newPB1)}</span>
          </div>
        )}
        <div className={styles.previewRow}>
          <span>{mode === 'subtract' ? 'Jumlah Transfer:' : 'Ditambah Item:'}</span>
          <span style={{ color: mode === 'subtract' ? '#DC2626' : '#059669' }}>
            {mode === 'subtract' ? '- ' : '+ '}
            {formatCurrency(itemTransferAmount)}
          </span>
        </div>
        {p.newDiscount > 0 && (
          <div className={styles.previewRow}>
            <span>Diskon:</span>
            <span style={{ color: '#DC2626' }}>- {formatCurrency(p.newDiscount)}</span>
          </div>
        )}
        <div className={styles.previewDivider}></div>
        <div
          className={styles.previewRow}
          style={{ fontWeight: 600, fontSize: '14px', marginTop: '8px' }}
        >
          <span>Total Baru:</span>
          <strong>{formatCurrency(p.newGrandTotal)}</strong>
        </div>
      </>
    );
  };

  const renderPreview = () => {
    if (selectedItemIds.size === 0 || !selectedTargetOrder) return null;

    return (
      <div className={styles.previewRow2Col}>
        <div className={styles.previewCard}>
          <div className={styles.previewTitle}>Pesanan Sumber ({sourceOrder.order_number}):</div>
          <div className={styles.previewDetails}>
            {renderPreviewBody(sourceOrderDetails, 'subtract', 'Memuat...')}
          </div>
        </div>

        <div className={styles.previewCardWithInfo}>
          <div className={styles.previewCard}>
            <div className={styles.previewTitle}>
              Pesanan Tujuan ({selectedTargetOrder.order_number}):
            </div>
            <div className={styles.previewDetails}>
              {renderPreviewBody(selectedTargetOrderDetails, 'add', 'Memuat...')}
            </div>
          </div>

          <div className={styles.previewInfoBox}>
            <strong>{selectedItemIds.size} item</strong> akan dipindahkan ke{' '}
            <strong>{selectedTargetOrder.order_number}</strong>
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#6B7280' }}>
              {Array.from(selectedItemIds.entries())
                .map(([itemId, qty]) => {
                  const item = availableItems.find((i) => i.id === itemId);
                  return item ? `${item.product_name} (x${qty})` : '';
                })
                .filter(Boolean)
                .join(', ')}
            </div>
          </div>
        </div>
      </div>
    );
  };

  /* ---------- JSX ---------- */

  return (
    <div className={styles.overlay} onClick={handleClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2>Pindahkan Item</h2>
            <p className={styles.subtitle}>
              Pindahkan item dari <strong>{sourceOrder.order_number}</strong> ke pesanan lain
            </p>
          </div>
          <button onClick={handleClose} className={styles.closeBtn}>
            <X size={24} />
          </button>
        </div>

        <div className={styles.content}>
          <div className={styles.sourceOrderCard}>
            <div className={styles.cardLabel}>Pesanan sumber:</div>
            <div className={styles.orderInfo}>
              <div className={styles.orderNumber}>{sourceOrder.order_number}</div>
              <div className={styles.orderDetails}>
                Meja: {sourceOrder.table_number || '-'} • Total:{' '}
                {formatCurrency(sourceOrder.grand_total)}
              </div>
            </div>
          </div>

          {availableItems.length === 0 ? (
            <div className={styles.emptyState}>
              <p>Tidak ada item yang bisa dipindahkan</p>
              <p className={styles.emptyHint}>Item yang sudah di-void tidak bisa dipindahkan</p>
            </div>
          ) : (
            <div className={styles.contentRow}>
              {/* Kolom item */}
              <div className={styles.columnSection}>
                <div className={styles.sectionLabel}>
                  Item untuk dipindahkan ({selectedItemIds.size} dipilih):
                </div>
                <div className={styles.itemsList}>
                  {availableItems.map((item) => {
                    const isSelected = selectedItemIds.has(item.id);
                    const selectedQty = selectedItemIds.get(item.id) || 1;
                    const maxQty = toNumber(item.qty, 1) || 1;
                    return (
                      // div (bukan button) karena di dalamnya ada button & input
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleToggleItem(item.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleToggleItem(item.id);
                          }
                        }}
                        className={
                          isSelected ? `${styles.itemCard} ${styles.itemCardSelected}` : styles.itemCard
                        }
                      >
                        <div className={styles.itemCardHeader}>
                          <div className={styles.itemName}>{item.product_name}</div>
                          <div className={styles.itemQty}>x{item.qty}</div>
                        </div>
                        <div className={styles.itemCardBody}>
                          {item.unit_price && (
                            <div>Harga: {formatCurrency(item.unit_price)} / item</div>
                          )}
                          <div className={styles.itemTotal}>
                            Total: {formatCurrency(item.line_total || 0)}
                          </div>
                        </div>

                        {isSelected && (
                          <div
                            className={styles.qtySelector}
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => e.stopPropagation()}
                          >
                            <label>Qty yang ingin dipindahkan:</label>
                            <div className={styles.qtySelectorInput}>
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateItemQty(item.id, Math.max(1, selectedQty - 1))
                                }
                                className={styles.qtyBtn}
                                disabled={selectedQty <= 1}
                              >
                                −
                              </button>
                              <input
                                type="number"
                                min="1"
                                max={maxQty}
                                value={selectedQty}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value, 10) || 1;
                                  handleUpdateItemQty(item.id, Math.min(Math.max(1, val), maxQty));
                                }}
                                className={styles.qtyInput}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateItemQty(item.id, Math.min(maxQty, selectedQty + 1))
                                }
                                className={styles.qtyBtn}
                                disabled={selectedQty >= maxQty}
                              >
                                +
                              </button>
                            </div>
                            <div className={styles.qtyInfo}>Tersedia: {item.qty} item</div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Kolom pesanan tujuan */}
              <div className={styles.columnSection}>
                {validTargetOrders.length === 0 ? (
                  <div className={styles.emptyState}>
                    <p>Tidak ada pesanan tujuan</p>
                    <p className={styles.emptyHint}>
                      Hanya pesanan dengan status Pending atau Diproses yang bisa menjadi tujuan
                    </p>
                  </div>
                ) : (
                  <>
                    <div className={styles.sectionLabel}>Pilih pesanan tujuan:</div>
                    <div className={styles.ordersList}>
                      {validTargetOrders.map((order) => {
                        const isSelected = selectedTargetOrderId === order.id;
                        return (
                          <button
                            key={order.id}
                            type="button"
                            onClick={() => setSelectedTargetOrderId(order.id)}
                            className={
                              isSelected
                                ? `${styles.orderCard} ${styles.orderCardSelected}`
                                : styles.orderCard
                            }
                            disabled={isLoadingTargetOrder && isSelected}
                          >
                            <div className={styles.orderCardHeader}>
                              <div className={styles.orderNumber}>
                                {order.order_number}
                                {isLoadingTargetOrder && isSelected && (
                                  <span
                                    style={{ marginLeft: '8px', fontSize: '12px', color: '#6B7280' }}
                                  >
                                    (loading...)
                                  </span>
                                )}
                              </div>
                              <div className={styles.orderStatus}>
                                {order.status === 'pending' ? 'Pending' : 'Diproses'}
                              </div>
                            </div>
                            <div className={styles.orderCardBody}>
                              <div>Meja: {order.table_number || '-'}</div>
                              <div>Pelanggan: {order.customer_name || '-'}</div>
                              <div className={styles.orderTotal}>
                                Total: {formatCurrency(order.grand_total)}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {selectedItemIds.size > 0 && renderPreview()}
        </div>

        <div className={styles.footer}>
          <button onClick={handleClose} className={styles.cancelBtn}>
            Batal
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitDisabled}
            className={
              submitDisabled ? `${styles.submitBtn} ${styles.submitBtnDisabled}` : styles.submitBtn
            }
          >
            {isSubmitting ? 'Memindahkan...' : `Pindahkan ${selectedItemIds.size} Item`}
          </button>
        </div>
      </div>
    </div>
  );
}