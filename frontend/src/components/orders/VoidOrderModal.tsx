import { useState } from 'react';
import { X } from 'lucide-react';
import type { OrderDetails } from '@/types/order';
import styles from './VoidOrderModal.module.css';

interface VoidOrderModalProps {
  isOpen: boolean;
  order: OrderDetails | null;
  isLoading?: boolean;
  onClose: () => void;
  onConfirm: (reason: string, pin: string, voidType: 'entire' | 'item', itemId?: string, newQty?: number) => void;
}

export function VoidOrderModal({ 
  isOpen, 
  order, 
  isLoading = false,
  onClose, 
  onConfirm 
}: VoidOrderModalProps) {
  const [reason, setReason] = useState('');
  const [pin, setPin] = useState('');
  const [voidType, setVoidType] = useState<'entire' | 'item'>('entire');
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [newQty, setNewQty] = useState<number>(1);

  if (!isOpen || !order) return null;

  const handleConfirm = () => {
    if (!reason.trim()) {
      alert('Alasan harus diisi');
      return;
    }

    if (!pin.trim()) {
      alert('PIN harus diisi');
      return;
    }

    if (voidType === 'item' && !selectedItemId) {
      alert('Pilih item yang akan di-cancel');
      return;
    }

    onConfirm(reason, pin, voidType, selectedItemId, voidType === 'item' ? newQty : undefined);
  };

  const selectedItem = voidType === 'item' && selectedItemId 
    ? order.items?.find(i => i.id === selectedItemId)
    : null;

  const formatCurrency = (amount: number) => {
    return `Rp ${Math.round(amount || 0).toLocaleString('id-ID')}`;
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>Cancel Pesanan</h2>
          <button onClick={onClose} className={styles.closeBtn}>
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className={styles.content}>
          {/* Order Info */}
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Detail Pesanan</h3>
            <div className={styles.infoGrid}>
              <div>
                <span className={styles.label}>No. Pesanan:</span>
                <span className={styles.value}>{order.order_number}</span>
              </div>
              <div>
                <span className={styles.label}>Total:</span>
                <span className={styles.value}>{formatCurrency(order.grand_total)}</span>
              </div>
            </div>
          </div>

          {/* Cancel Type Selection */}
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Tipe Cancel</h3>
            <div className={styles.voidTypeGroup}>
              <label className={styles.radioLabel}>
                <input
                  type="radio"
                  name="voidType"
                  value="entire"
                  checked={voidType === 'entire'}
                  onChange={(e) => {
                    setVoidType(e.target.value as 'entire' | 'item');
                    setSelectedItemId('');
                  }}
                />
                <span>Cancel Seluruh Pesanan</span>
              </label>
              <label className={styles.radioLabel}>
                <input
                  type="radio"
                  name="voidType"
                  value="item"
                  checked={voidType === 'item'}
                  onChange={(e) => {
                    setVoidType(e.target.value as 'entire' | 'item');
                  }}
                />
                <span>Cancel Per Item / Qty</span>
              </label>
            </div>
          </div>

          {/* Item Selection for Per-Item Cancel */}
          {voidType === 'item' && order.items && order.items.length > 0 && (
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>Pilih Item</h3>
              <select
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                className={styles.select}
              >
                <option value="">-- Pilih Item --</option>
                {order.items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.product_name} x{item.qty} - {formatCurrency(item.line_total)}
                  </option>
                ))}
              </select>

              {/* Qty Input for Selected Item */}
              {selectedItem && (
                <div className={styles.qtySection}>
                  <label className={styles.label}>
                    Qty yang di-cancel (dari {selectedItem.qty} qty):
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={selectedItem.qty}
                    value={newQty}
                    onChange={(e) => setNewQty(Math.min(selectedItem.qty, Math.max(1, parseInt(e.target.value) || 1)))}
                    className={styles.input}
                  />
                  <div className={styles.info}>
                    Qty tersisa: {selectedItem.qty - newQty}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Reason Input */}
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Alasan Cancel</h3>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Bahan tidak tersedia, Kesalahan order, dll."
              className={styles.textarea}
              rows={3}
            />
          </div>

          {/* PIN Input */}
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>PIN Verifikasi</h3>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Masukkan PIN Anda"
              className={styles.input}
              maxLength={6}
            />
          </div>

          {/* Summary */}
          <div className={`${styles.section} ${styles.warningSection}`}>
            <p className={styles.warningTitle}>⚠️ Perhatian:</p>
            <ul className={styles.warningList}>
              <li>Cancel akan mengembalikan qty ke stok produk</li>
              <li>Total pesanan akan ditampilkan sebagai negatif di laporan</li>
              <li>Tindakan ini tidak dapat dibatalkan</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <button onClick={onClose} className={styles.cancelBtn}>
            Batal
          </button>
          <button 
            onClick={handleConfirm} 
            className={styles.confirmBtn}
            disabled={isLoading}
          >
            {isLoading ? 'Memproses...' : 'Cancel Pesanan'}
          </button>
        </div>
      </div>
    </div>
  );
}
