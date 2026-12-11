import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { patchProductQty, type Product } from '@/services/product.service'
import styles from './PatchQtyModal.module.css'

interface PatchQtyModalProps {
  product: Product
  storeId: string
  onClose: () => void
  onSuccess: () => void
}

export default function PatchQtyModal({
  product,
  storeId,
  onClose,
  onSuccess,
}: PatchQtyModalProps) {
  const [qty, setQty] = useState<string>(product.stock_qty.toString())
  const oldQty = product.stock_qty
  const newQty = parseInt(qty) || 0
  const qtyChange = newQty - oldQty

  const mutation = useMutation({
    mutationFn: () => patchProductQty(storeId, product.id, newQty),
    onSuccess: () => {
      toast.success('Stok produk berhasil diperbarui!')
      onSuccess()
      onClose()
    },
    onError: (error: any) => {
      const errorMsg =
        error?.response?.data?.message ||
        error?.message ||
        'Gagal memperbarui stok produk'
      toast.error(errorMsg)
    },
  })

  const isValid = qty !== '' && newQty >= 0 && newQty !== oldQty

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>📤 Update Qty Produk</h2>
          <button className={styles.btnClose} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className={styles.section}>
          <div className={styles.stockInfo}>
            <div className={styles.stockInfoItem}>
              <div className={styles.stockInfoLabel}>Stok Saat Ini</div>
              <div className={styles.stockInfoValue}>{oldQty}</div>
            </div>
            <div className={styles.stockInfoItem}>
              <div className={styles.stockInfoLabel}>Stok Minimum</div>
              <div
                className={`${styles.stockInfoValue} ${
                  oldQty <= product.min_stock ? styles.warning : ''
                }`}
              >
                {product.min_stock}
                {oldQty <= product.min_stock && ' ⚠️'}
              </div>
            </div>
          </div>
        </div>

        <div className={styles.section}>
          <label className={styles.label}>Stok Baru *</label>
          <div className={styles.inputGroup}>
            <input
              className={styles.input}
              type="number"
              min="0"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="0"
              autoFocus
            />
          </div>
        </div>

        {qty !== '' && qty !== oldQty.toString() && (
          <div
            className={`${styles.changeInfo} ${
              qtyChange > 0 ? styles.increase : styles.decrease
            }`}
          >
            <div className={styles.changeLabel}>Perubahan Stok:</div>
            <div
              className={`${styles.changeValue} ${
                qtyChange > 0 ? styles.increase : styles.decrease
              }`}
            >
              {qtyChange > 0 ? '+' : ''}{qtyChange}
            </div>
          </div>
        )}

        {mutation.error && (
          <p className={styles.errMsg}>
            {(mutation.error as any)?.response?.data?.message ||
              (mutation.error as Error)?.message}
          </p>
        )}

        <div className={styles.modalActions}>
          <button className={styles.btnSecondary} onClick={onClose}>
            Batal
          </button>
          <button
            className={styles.btnPrimary}
            disabled={!isValid || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? '⏳ Menyimpan...' : '✓ Simpan Stok'}
          </button>
        </div>
      </div>
    </div>
  )
}
