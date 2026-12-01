import { useState } from 'react';
import { X, CreditCard, Wallet, Smartphone, ShoppingBag, Gift, AlertCircle } from 'lucide-react';
import styles from './PaymentModal.module.css';
import { validateVoucher } from '@/services/voucher.service';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderTotal: number; // Grand total dari backend (source of truth)
  orderSubtotal?: number;
  orderDiscount?: number;
  orderDiscountName?: string;
  orderTax?: number;
  orderServiceCharge?: number;
  orderType?: 'dine_in' | 'take_away' | 'takeaway' | 'delivery';
  availablePromos?: PromoCode[];
  orderItems?: Array<{ product_id: string; product_name?: string; category_id?: string; category_name?: string; quantity: number; price?: number; line_total?: number }>;
  onPayment: (data: PaymentData) => void;
}

interface PromoCode {
  id: string;
  code: string;
  name: string;
  type: 'percentage' | 'fixed';
  value: number;
  description?: string;
}

interface PaymentData {
  method: string;
  amount: number;
  tenderedAmount?: number;
  changeAmount?: number;
  referenceNo?: string;
  promoCode?: string;
}

const PAYMENT_METHODS = [
  { id: 'cash', name: 'Cash', type: 'cash', icon: Wallet },
  { id: 'qris', name: 'QRIS', type: 'qris', icon: Smartphone },
  { id: 'complimentary', name: 'Complimentary (Gratis)', type: 'complimentary', icon: Gift },
  { id: 'gofood', name: 'GoFood', type: 'ewallet', icon: ShoppingBag },
  { id: 'grabfood', name: 'GrabFood', type: 'ewallet', icon: ShoppingBag },
  { id: 'shopeefood', name: 'ShopeeFood', type: 'ewallet', icon: ShoppingBag },
  { id: 'cc_mandiri', name: 'Kartu Kredit Mandiri', type: 'credit_card', icon: CreditCard },
  { id: 'debit_mandiri', name: 'Debit Mandiri', type: 'debit', icon: CreditCard },
  { id: 'debit_bca', name: 'Debit BCA', type: 'debit', icon: CreditCard },
  { id: 'debit_bni', name: 'Debit BNI', type: 'debit', icon: CreditCard },
];

export const PaymentModal = ({
  isOpen,
  onClose,
  orderTotal,
  orderSubtotal = 0,
  orderDiscount = 0,
  orderDiscountName = '',
  orderServiceCharge = 0,
  orderTax = 0,
  orderType = 'dine_in',
  availablePromos = [],
  orderItems = [],
  onPayment,
}: PaymentModalProps) => {
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [tenderedAmount, setTenderedAmount] = useState<string>('');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [selectedPromo, setSelectedPromo] = useState<string>('');
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [voucherValidation, setVoucherValidation] = useState<any>(null);
  const [voucherError, setVoucherError] = useState<string>('');

  if (!isOpen) return null;

  const formatCurrency = (value: number): string => {
    return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
  };

  const parseAmount = (value: string): number => {
    return parseFloat(value.replace(/[^0-9]/g, '')) || 0;
  };

  // Pre-calculate all values before rendering - use backend values when available
  const promoDiscount = voucherValidation?.discount || 0;
  const totalDiscount = Number(orderDiscount) + promoDiscount;
  
  // If voucher applied, recalculate SC and Tax based on new subtotal
  let displayServiceCharge = Number(orderServiceCharge) || 0;
  let displayTax = Number(orderTax) || 0;
  let finalTotal = orderTotal;
  
  if (promoDiscount > 0) {
    // Recalculate with voucher discount
    const subtotalAfterDiscount = parseFloat(String(orderSubtotal)) - totalDiscount;
    const SC_RATE = 0.05;
    const PB1_RATE = 0.10;
    
    // 1. SC dari subtotal after discount (hanya untuk dine_in)
    displayServiceCharge = (orderType === 'dine_in') ? subtotalAfterDiscount * SC_RATE : 0;
    
    // 2. Tax dari (subtotal after discount + SC)
    const baseForTax = subtotalAfterDiscount + displayServiceCharge;
    displayTax = baseForTax * PB1_RATE;
    
    // 3. Final total
    finalTotal = subtotalAfterDiscount + displayServiceCharge + displayTax;
  }
  
  const changeAmount = selectedMethod === 'cash' ? (parseAmount(tenderedAmount) - finalTotal) : 0;
  const isValidPayment = selectedMethod && 
    (selectedMethod === 'complimentary' || selectedMethod !== 'cash' || parseAmount(tenderedAmount) >= finalTotal);

  const handleMethodSelect = (methodId: string) => {
    setSelectedMethod(methodId);
    setTenderedAmount('');
    setReferenceNo('');
    setSelectedPromo('');
    setShowPaymentForm(true);
  };

  const handlePayment = () => {
    if (!selectedMethod) return;

    const tenderedNum = tenderedAmount ? parseAmount(tenderedAmount) : finalTotal;
    const changeNum = selectedMethod === 'cash' ? (tenderedNum - finalTotal) : 0;

    // Validate cash payment has enough tendered amount
    if (selectedMethod === 'cash' && tenderedNum < finalTotal) {
      alert(`Uang diterima tidak cukup! Minimal: ${formatCurrency(finalTotal)}`);
      return;
    }

    const paymentData: PaymentData = {
      method: selectedMethod,
      amount: finalTotal,
      tenderedAmount: selectedMethod === 'cash' ? tenderedNum : undefined,
      changeAmount: selectedMethod === 'cash' ? changeNum : undefined,
      referenceNo: referenceNo || undefined,
      promoCode: selectedPromo || undefined,
    };

    console.log('💰 Payment submitted:', paymentData);

    onPayment(paymentData);
    handleClose();
  };

  const handleClose = () => {
    setSelectedMethod(null);
    setTenderedAmount('');
    setReferenceNo('');
    setSelectedPromo('');
    setShowPaymentForm(false);
    setVoucherValidation(null);
    setVoucherError('');
    onClose();
  };

  const handlePromoSelect = async (promoCode: string) => {
    console.log('Promo selected:', promoCode);
    setSelectedPromo(promoCode);
    setVoucherValidation(null);
    setVoucherError('');

    if (!promoCode) return;

    // Validate voucher with actual cart data
    try {
      const result = await validateVoucher({
        code: promoCode,
        cart: {
          subtotal: orderSubtotal,
          items: orderItems,
        },
      });

      console.log('Voucher validation result:', result);
      setVoucherValidation(result.data);
      setVoucherError('');
    } catch (err: any) {
      console.error('Voucher validation error:', err);
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to validate voucher';
      setVoucherError(errorMessage);
      setVoucherValidation(null);
      setSelectedPromo(''); // Reset selection on error
    }
  };

  const selectedMethodData = PAYMENT_METHODS.find(m => m.id === selectedMethod);

  return (
    <div className={styles.overlay} onClick={handleClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Pembayaran</h2>
          <button className={styles.closeBtn} onClick={handleClose}>
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className={styles.content}>
          {/* LEFT COLUMN - Items & Summary */}
          <div className={styles.leftColumn}>
            {/* Order Total - Show always but update based on promo selection */}
            <div className={styles.totalSection}>
              <div className={styles.totalLabel}>Rincian Tagihan</div>
              
              <div className={styles.breakdown}>
                {/* Show order items detail */}
                {orderItems && orderItems.length > 0 && (
                  <div className={styles.itemsDetail}>
                    <div className={styles.itemsListHeader}>Daftar Item:</div>
                    {orderItems.map((item, idx) => (
                      <div key={idx} className={styles.itemRow}>
                        <div className={styles.itemNameCol}>
                          <div className={styles.itemName}>{item.product_name || `Item ${idx + 1}`}</div>
                          <div className={styles.itemCategory}>{item.category_name || '-'}</div>
                        </div>
                        <span className={styles.itemQtyCol}>
                          {item.quantity}x
                        </span>
                        <span className={styles.itemPriceCol}>
                          {formatCurrency((item.line_total || (item.price || 0) * item.quantity))}
                        </span>
                      </div>
                    ))}
                    <div className={styles.itemsDivider}></div>
                  </div>
                )}
                
                <div className={styles.breakdownRow}>
                  <span className={styles.breakdownLabel}>Subtotal</span>
                  <span className={styles.breakdownValue}>{formatCurrency(orderSubtotal)}</span>
                </div>
                
                {totalDiscount > 0 && (
                  <div className={styles.breakdownRow}>
                    <span className={styles.breakdownLabel}>
                      Diskon
                      {selectedPromo && voucherValidation && (
                        <span className={styles.promoTag}> ({selectedPromo})</span>
                      )}
                      {orderDiscount > 0 && orderDiscountName && !selectedPromo && (
                        <span className={styles.promoTag}> ({orderDiscountName})</span>
                      )}
                    </span>
                    <span className={`${styles.breakdownValue} ${styles.breakdownDiscount}`}>
                      - {formatCurrency(totalDiscount)}
                    </span>
                  </div>
                )}
                
                {Number(displayServiceCharge) > 0 && (
                  <div className={styles.breakdownRow}>
                    <span className={styles.breakdownLabel}>Service Charge</span>
                    <span className={styles.breakdownValue}>
                      {formatCurrency(displayServiceCharge)}
                    </span>
                  </div>
                )}
                
                {Number(displayTax) > 0 && (
                  <div className={styles.breakdownRow}>
                    <span className={styles.breakdownLabel}>Pajak</span>
                    <span className={styles.breakdownValue}>
                      {formatCurrency(displayTax)}
                    </span>
                  </div>
                )}
                
                <div className={styles.breakdownDivider}></div>
                
                <div className={styles.breakdownRow}>
                  <span className={styles.breakdownTotal}>Total</span>
                  <span className={styles.breakdownTotalValue}>
                    {formatCurrency(finalTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN - Payment Methods & Form */}
          <div className={styles.rightColumn}>

          {!showPaymentForm ? (
            <>
              {/* Payment Methods */}
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Pilih Metode Pembayaran</h3>
                <div className={styles.selectWrapper}>
                  <select
                    className={styles.paymentSelect}
                    value={selectedMethod || ''}
                    onChange={(e) => {
                      if (e.target.value) {
                        handleMethodSelect(e.target.value);
                      }
                    }}
                  >
                    <option value="">-- Pilih Metode Pembayaran --</option>
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method.id} value={method.id}>
                        {method.name}
                      </option>
                    ))}
                  </select>
                  <div className={styles.selectIcon}>
                    <CreditCard className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Payment Form */}
              <div className={styles.paymentForm}>
                <div className={styles.selectedMethod}>
                  {selectedMethodData && (
                    <>
                      <selectedMethodData.icon className="w-5 h-5" />
                      <span>{selectedMethodData.name}</span>
                    </>
                  )}
                  <button
                    className={styles.changeMethodBtn}
                    onClick={() => setShowPaymentForm(false)}
                  >
                    Ganti Metode
                  </button>
                </div>

                {/* Promo Code */}
                {availablePromos.length > 0 && (
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Kode Promo (Optional)</label>
                    {orderDiscount > 0 ? (
                      <div className={styles.promoDisabled}>
                        <span className={styles.promoDisabledText}>
                          ✓ Diskon sudah diterapkan
                          {orderDiscountName && (
                            <span className={styles.promoCodeBadge}>{orderDiscountName}</span>
                          )}
                        </span>
                        <div className={styles.promoDisabledAmount}>
                          Potongan: {formatCurrency(orderDiscount)}
                        </div>
                        <p className={styles.promoDisabledNote}>
                          Promo tidak dapat digabungkan dengan diskon yang sudah ada
                        </p>
                      </div>
                    ) : (
                      <>
                        <select
                          className={styles.select}
                          value={selectedPromo}
                          onChange={(e) => handlePromoSelect(e.target.value)}
                        >
                          <option value="">Pilih Promo</option>
                          {availablePromos.map((promo) => (
                            <option key={promo.id} value={promo.code}>
                              {promo.code} - {promo.name} 
                              {promo.type === 'percentage' 
                                ? ` (${promo.value}%)` 
                                : ` (${formatCurrency(promo.value)})`}
                            </option>
                          ))}
                        </select>
                        {voucherError && (
                          <div className={styles.promoError}>
                            <AlertCircle className="w-4 h-4" />
                            <span>{voucherError}</span>
                          </div>
                        )}
                        {voucherValidation && (
                          <div className={styles.voucherBreakdown}>
                            {/* Show voucher scope details */}
                            {voucherValidation.voucher?.scope_type && voucherValidation.voucher?.scope_info && (
                              <div className={styles.scopeSection}>
                                <div className={styles.scopeTitle}>
                                  Rincian Diskon:
                                </div>
                                <ul className={styles.scopeList}>
                                  {voucherValidation.voucher.scope_info.map((item: any) => (
                                    <li key={item.id}>
                                      <span className={styles.scopeItemName}>{item.name}</span>
                                    </li>
                                  ))}
                                </ul>
                                <div className={styles.applicableInfo}>
                                  <span>Items terpengaruh: {voucherValidation.applicable_items_count}</span>
                                  <span>Subtotal applicable: {formatCurrency(voucherValidation.applicable_subtotal)}</span>
                                </div>
                              </div>
                            )}
                            {voucherValidation && (
                              <div className={styles.voucherDiscount}>
                                <span>Potongan harga:</span>
                                <span className={styles.discountAmount}>
                                  {formatCurrency(voucherValidation.discount || 0)}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                        {selectedPromo && !voucherError && !voucherValidation && (
                          <div className={styles.promoInfo}>
                            {availablePromos.find(p => p.code === selectedPromo)?.description}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Cash specific fields */}
                {selectedMethod === 'cash' && (
                  <>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Uang Diterima</label>
                      <input
                        type="text"
                        className={styles.input}
                        value={tenderedAmount ? formatCurrency(parseAmount(tenderedAmount)) : ''}
                        onChange={(e) => setTenderedAmount(e.target.value)}
                        placeholder="Masukkan uang diterima"
                      />
                    </div>

                    {tenderedAmount && (
                      <div className={styles.changeSection}>
                        <span className={styles.changeLabel}>Kembalian:</span>
                        <span className={styles.changeAmount}>
                          {formatCurrency(changeAmount)}
                        </span>
                      </div>
                    )}
                  </>
                )}

                {/* Reference Number for non-cash and non-complimentary */}
                {selectedMethod !== 'cash' && selectedMethod !== 'complimentary' && (
                  <div className={styles.formGroup}>
                    <label className={styles.label}>No. Referensi (Optional)</label>
                    <input
                      type="text"
                      className={styles.input}
                      value={referenceNo}
                      onChange={(e) => setReferenceNo(e.target.value)}
                      placeholder="Masukkan nomor referensi"
                    />
                  </div>
                )}

                {/* Complimentary Note */}
                {selectedMethod === 'complimentary' && (
                  <div className={styles.formGroup}>
                    <div className={styles.complimentaryNote}>
                      <Gift className="w-5 h-5 text-yellow-600" />
                      <div>
                        <p className={styles.complimentaryTitle}>Pembayaran Gratis</p>
                        <p className={styles.complimentaryDesc}>
                          Order ini akan ditandai sebagai complimentary (gratis)
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Quick amount buttons for cash */}
                {selectedMethod === 'cash' && (
                  <div className={styles.quickAmounts}>
                    <div className={styles.quickAmountsLabel}>Nominal Cepat:</div>
                    <div className={styles.quickAmountsGrid}>
                      {[50000, 100000, 200000, 500000].map((value) => (
                        <button
                          key={value}
                          className={styles.quickAmountBtn}
                          onClick={() => setTenderedAmount(value.toString())}
                        >
                          {formatCurrency(value)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className={styles.actions}>
                <button
                  className={styles.cancelBtn}
                  onClick={() => setShowPaymentForm(false)}
                >
                  Kembali
                </button>
                <button
                  className={styles.confirmBtn}
                  onClick={handlePayment}
                  disabled={!isValidPayment}
                >
                  Bayar {formatCurrency(finalTotal)}
                </button>
              </div>
            </>
          )}
          </div>
        </div>
      </div>
    </div>
  );
};
