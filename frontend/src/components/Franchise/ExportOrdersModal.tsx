import React, { useState } from 'react';
import { X, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import franchiseOrderService from '@/services/franchiseOrderService';

interface ExportOrdersModalProps {
  storeId: string;
  storeName?: string;
  onClose: () => void;
  onError?: (error: string) => void;
}

export const ExportOrdersModal: React.FC<ExportOrdersModalProps> = ({
  storeId,
  storeName = 'Store',
  onClose,
  onError
}) => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    if (!startDate || !endDate) {
      onError?.('Please select both start and end dates');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      onError?.('Start date must be before end date');
      return;
    }

    try {
      setLoading(true);
      const response = await franchiseOrderService.getOrdersForExport(storeId, {
        startDate,
        endDate,
        status: status || undefined
      });

      if (!response.data || response.data.length === 0) {
        onError?.('No orders found for the selected criteria');
        return;
      }

      // Transform data for Excel
      const transformedData = transformToExcelFormat(response.data);
      generateExcel(transformedData, startDate, endDate, response.data);
      onClose();
    } catch (error: any) {
      onError?.(error.response?.data?.message || 'Failed to export orders');
    } finally {
      setLoading(false);
    }
  };

  const transformToExcelFormat = (orders: any[]) => {
    // Get all unique product names and dates
    const allDates = new Set<string>();
    const allProducts = new Map<string, any>();
    const ordersByDate = new Map<string, any>();

    orders.forEach((order: any) => {
      if (order.order_date) {
        allDates.add(order.order_date);
        if (!ordersByDate.has(order.order_date)) {
          ordersByDate.set(order.order_date, order);
        }
      }
      if (order.items && Array.isArray(order.items)) {
        order.items.forEach((item: any) => {
          if (!allProducts.has(item.productName)) {
            allProducts.set(item.productName, {});
          }
        });
      }
    });

    const sortedDates = Array.from(allDates).sort();
    const sortedProducts = Array.from(allProducts.keys()).sort();
    
    // Store for use in generateExcel
    (transformToExcelFormat as any).dateColumnInfo = sortedDates.map((date: string) => ({
      date,
      dateStr: new Date(date).toLocaleDateString('id-ID', { 
        year: '2-digit', 
        month: '2-digit', 
        day: '2-digit' 
      })
    }));

    // Create data matrix
    const data: any[] = [];

    // Add header rows
    data.push([`REKAP GABUNGAN ORDERAN ${storeName.toUpperCase()}`]);
    data.push([
      `Periode ${sortedDates[0] ? new Date(sortedDates[0]).toLocaleDateString('id-ID', { year: 'numeric', month: 'numeric', day: 'numeric' }) : ''} - ${sortedDates[sortedDates.length - 1] ? new Date(sortedDates[sortedDates.length - 1]).toLocaleDateString('id-ID', { year: 'numeric', month: 'numeric', day: 'numeric' }) : ''}`
    ]);
    data.push([]);

    // Header row with dates (qty columns only for each date)
    const headerRow = ['No', 'Menu', 'Harga/Qty', 'PB1 %', 'Nominal PB1'];
    const dateColumnInfo = (transformToExcelFormat as any).dateColumnInfo;
    dateColumnInfo.forEach((dateInfo: any) => {
      headerRow.push(dateInfo.dateStr); // qty column only
    });
    headerRow.push('Total Qty');
    headerRow.push('Total Harga');
    headerRow.push('Total + Pajak');
    data.push(headerRow);

    // Data rows with no
    let rowNum = 1;
    const totals: { [key: number]: { qty: number; price: number } } = {};

    sortedProducts.forEach(productName => {
      // Get price for this product (from first occurrence)
      let productPrice = 0;
      for (const order of orders) {
        if (order.items) {
          const item = order.items.find((i: any) => i.productName === productName);
          if (item) {
            productPrice = item.unitPrice || 0;
            break;
          }
        }
      }

      const row: any[] = [rowNum++, productName, productPrice > 0 ? `Rp ${productPrice.toLocaleString('id-ID')}` : ''];
      
      // Get PB1% dari first order (akan sama untuk semua product dalam order yang sama)
      const firstOrder = orders[0];
      const pb1Percentage = firstOrder?.pb1_percentage || 10;
      row.push(`${pb1Percentage}%`);
      
      // Placeholder for Nominal PB1 - will be filled after calculating total
      const nominalPB1Index = row.length;
      row.push(''); // Placeholder
      
      let productTotalQty = 0;
      let productTotalPrice = 0;

      dateColumnInfo.forEach((dateInfo: any, dateIdx: number) => {
        if (!totals[dateIdx]) {
          totals[dateIdx] = { qty: 0, price: 0 };
        }

        const order = orders.find(o => o.order_date === dateInfo.date);
        const item = order?.items?.find((i: any) => i.productName === productName);
        const quantity = item?.quantity || 0;
        const lineTotal = item?.lineTotal || 0;

        // Add qty only
        row.push(quantity > 0 ? quantity : '');

        if (quantity > 0) {
          totals[dateIdx].qty = (totals[dateIdx].qty || 0) + quantity;
          totals[dateIdx].price = (totals[dateIdx].price || 0) + lineTotal;
          productTotalQty += quantity;
          productTotalPrice += lineTotal;
        }
      });

      row.push(productTotalQty > 0 ? productTotalQty : '');
      row.push(productTotalPrice > 0 ? productTotalPrice : '');
      
      // Calculate Nominal PB1 dari total dan Total + Pajak
      const nominalPB1 = (productTotalPrice * pb1Percentage) / 100;
      const totalWithPajak = productTotalPrice + nominalPB1;
      
      // Fill in the Nominal PB1 value at the correct position
      row[nominalPB1Index] = nominalPB1 > 0 ? nominalPB1 : '';
      
      row.push(totalWithPajak > 0 ? totalWithPajak : '');
      
      data.push(row);
    });

    // Add total row
    const totalRow: any[] = ['', 'TOTAL KESELURUHAN', '', ''];
    let grandTotalQty = 0;
    let grandTotalPrice = 0;
    let grandNominalPB1 = 0;
    let grandTotalWithPajak = 0;

    // Calculate grand total nominal PB1 dan total dengan pajak
    const firstOrder = orders[0];
    const pb1Percentage = firstOrder?.pb1_percentage || 10;

    // Add Nominal PB1 total (after PB1% column)
    dateColumnInfo.forEach((_: any, idx: number) => {
      grandTotalQty += totals[idx]?.qty || 0;
      grandTotalPrice += totals[idx]?.price || 0;
    });
    
    grandNominalPB1 = (grandTotalPrice * pb1Percentage) / 100;
    totalRow.push(grandNominalPB1 > 0 ? grandNominalPB1 : '');

    // Add date columns with quantities
    dateColumnInfo.forEach((_: any, idx: number) => {
      totalRow.push(totals[idx]?.qty > 0 ? totals[idx].qty : '');
    });

    // Add totals at the end
    totalRow.push(grandTotalQty > 0 ? grandTotalQty : '');
    totalRow.push(grandTotalPrice > 0 ? grandTotalPrice : '');
    
    grandTotalWithPajak = grandTotalPrice + grandNominalPB1;
    totalRow.push(grandTotalWithPajak > 0 ? grandTotalWithPajak : '');
    
    data.push(totalRow);

    return data;
  };

  const generateExcel = (data: any[], startDate: string, endDate: string, rawOrders: any[]) => {
    // Create workbook with 2 sheets: summary dan detail
    const wb = XLSX.utils.book_new();

    // Sheet 1: Summary (existing format)
    const ws1 = XLSX.utils.aoa_to_sheet(data);
    
    // Get number of date columns from stored value
    const dateColumnInfo = (transformToExcelFormat as any).dateColumnInfo || [];
    const numDateColumns = dateColumnInfo.length;
    
    ws1['!cols'] = [
      { wch: 5 },   // No (col 0)
      { wch: 15 },  // Menu (col 1)
      { wch: 12 },  // Harga/Qty (col 2)
      { wch: 8 },   // PB1 % (col 3)
      { wch: 15 },  // Nominal PB1 (col 4)
      ...Array(numDateColumns).fill({ wch: 10 }), // Date columns
      { wch: 12 },  // Total Qty
      { wch: 15 },  // Total Harga
      { wch: 15 }   // Total + Pajak
    ];

    // Format cells for summary sheet
    const wsRange = XLSX.utils.decode_range(ws1['!ref'] || 'A1');
    const headerColCount = data[3]?.length || 0; // Total columns
    const totalHargaCol = headerColCount - 2; // Total Harga column
    const totalWithPajakCol = headerColCount - 1; // Total + Pajak column
    
    for (let row = wsRange.s.r; row <= wsRange.e.r; row++) {
      for (let col = wsRange.s.c; col <= wsRange.e.c; col++) {
        const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
        const cell = ws1[cellAddress];

        if (!cell) continue;

        // Header styling (row 0 - title)
        if (row === 0) {
          cell.fill = { patternType: 'solid', fgColor: { rgb: '1F4E78' } };
          cell.font = { color: { rgb: 'FFFFFF' }, bold: true, size: 12 };
          cell.alignment = { horizontal: 'center', vertical: 'center' };
        }

        // Header styling (row 3 - column headers with different colors)
        if (row === 3) {
          cell.font = { color: { rgb: 'FFFFFF' }, bold: true };
          cell.alignment = { horizontal: 'center', vertical: 'center' };

          // Different colors for different columns
          if (col === 0) {
            // No - Light Blue
            cell.fill = { patternType: 'solid', fgColor: { rgb: '4472C4' } };
          } else if (col === 1) {
            // Menu - Medium Blue
            cell.fill = { patternType: 'solid', fgColor: { rgb: '366092' } };
          } else if (col === 2) {
            // Harga/Qty - Teal
            cell.fill = { patternType: 'solid', fgColor: { rgb: '00B0F0' } };
          } else if (col === 3) {
            // PB1 % - Purple
            cell.fill = { patternType: 'solid', fgColor: { rgb: '7030A0' } };
          } else if (col === 4) {
            // Nominal PB1 - Yellow/Gold
            cell.fill = { patternType: 'solid', fgColor: { rgb: 'F4B183' } };
          } else if (col === totalHargaCol) {
            // Total Harga - Orange
            cell.fill = { patternType: 'solid', fgColor: { rgb: 'FF8C42' } };
          } else if (col === totalWithPajakCol) {
            // Total + Pajak - Red/Pink
            cell.fill = { patternType: 'solid', fgColor: { rgb: 'E74C3C' } };
          } else {
            // Date columns and Total Qty - Blue gradient
            cell.fill = { patternType: 'solid', fgColor: { rgb: '5B9BD5' } };
          }
        }

        // Total row styling
        if (row === wsRange.e.r) {
          cell.fill = { patternType: 'solid', fgColor: { rgb: '1F4E78' } };
          cell.font = { color: { rgb: 'FFFFFF' }, bold: true };
          cell.alignment = { horizontal: 'center', vertical: 'center' };
        }

        // Center alignment for numbers and right align for prices
        if (row > 3 && row < wsRange.e.r) {
          if (col > 1) {
            cell.alignment = { horizontal: 'right', vertical: 'center' };
          }
        }

        // Format as currency for price columns
        if (row > 3 && col > 2 && col % 2 === 0) {
          // This is a price column (even column index after Harga/Qty)
          if (typeof cell.v === 'number' && cell.v > 0) {
            cell.numFmt = '#,##0';
          }
        }
      }
    }

    // Merge cells for title
    ws1['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: wsRange.e.c } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: wsRange.e.c } }
    ];

    // Sheet 2: Detail Orders (dengan PB1%)
    const detailData: any[] = [];
    
    // Add header
    detailData.push(['DETAIL PESANAN FRANCHISE']);
    detailData.push([
      `Periode ${new Date(startDate).toLocaleDateString('id-ID')} - ${new Date(endDate).toLocaleDateString('id-ID')}`
    ]);
    detailData.push([]);

    // Column headers
    const detailHeader = ['No', 'No Order', 'Tanggal', 'Nominal Sebelum PB1', 'PB1 %', 'Nominal PB1', 'Total', 'Dibayar', 'Status'];
    detailData.push(detailHeader);

    // Data rows - satu row per order
    let detailRowNum = 1;
    rawOrders.forEach((order: any) => {
      const statusText = order.status === 'paid' ? 'BAYAR' : 'UTANG';
      const dateStr = order.order_date 
        ? new Date(order.order_date).toLocaleDateString('id-ID', { year: 'numeric', month: '2-digit', day: '2-digit' })
        : '-';
      
      const totalAmount = order.total_amount || 0;
      const pb1Percentage = order.pb1_percentage || 10;
      const pb1Amount = (totalAmount * pb1Percentage) / 100;
      
      detailData.push([
        detailRowNum++,
        order.order_number,
        dateStr,
        totalAmount,
        pb1Percentage,
        pb1Amount,
        totalAmount,
        order.paid_amount || 0,
        statusText
      ]);
    });

    XLSX.utils.book_append_sheet(wb, ws1, 'Ringkasan');

    // If we have detail data, add it
    if (detailData.length > 4) {
      const ws2 = XLSX.utils.aoa_to_sheet(detailData);
      ws2['!cols'] = [
        { wch: 5 },   // No
        { wch: 15 },  // No Order
        { wch: 12 },  // Tanggal
        { wch: 18 },  // Nominal Sebelum PB1
        { wch: 10 },  // PB1 %
        { wch: 15 },  // Nominal PB1
        { wch: 15 },  // Total
        { wch: 15 },  // Dibayar
        { wch: 12 }   // Status
      ];

      // Format cells for detail sheet
      const detailRange = XLSX.utils.decode_range(ws2['!ref'] || 'A1');
      
      for (let row = detailRange.s.r; row <= detailRange.e.r; row++) {
        for (let col = detailRange.s.c; col <= detailRange.e.c; col++) {
          const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
          const cell = ws2[cellAddress];

          if (!cell) continue;

          // Header styling (row 0 - title)
          if (row === 0) {
            cell.fill = { patternType: 'solid', fgColor: { rgb: '1F4E78' } };
            cell.font = { color: { rgb: 'FFFFFF' }, bold: true, size: 12 };
            cell.alignment = { horizontal: 'center', vertical: 'center' };
          }

          // Column header styling (row 3)
          if (row === 3) {
            cell.fill = { patternType: 'solid', fgColor: { rgb: '366092' } };
            cell.font = { color: { rgb: 'FFFFFF' }, bold: true };
            cell.alignment = { horizontal: 'center', vertical: 'center' };
          }

          // Data rows formatting
          if (row > 3) {
            if (col > 1) {
              // Right align for numbers
              cell.alignment = { horizontal: 'right', vertical: 'center' };
              
              // Format as currency for numeric columns (except PB1%)
              if (col !== 4 && typeof cell.v === 'number' && cell.v > 0) {
                cell.numFmt = '#,##0';
              }
              
              // Format PB1% with decimal
              if (col === 4 && typeof cell.v === 'number') {
                cell.numFmt = '0.00';
              }
            } else {
              cell.alignment = { horizontal: 'center', vertical: 'center' };
            }
          }

          // Merge cells for title in detail sheet
          ws2['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: detailRange.e.c } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: detailRange.e.c } }
          ];
        }
      }

      XLSX.utils.book_append_sheet(wb, ws2, 'Detail');
    } else {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([]), 'Detail');
    }

    const fileName = `Order_${new Date(startDate).toLocaleDateString('id-ID')}__${new Date(endDate).toLocaleDateString('id-ID')}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          backgroundColor: 'white',
          borderRadius: '0.5rem',
          boxShadow: '0 20px 25px rgba(0, 0, 0, 0.15)',
          maxWidth: '500px',
          width: '90%',
          padding: '2rem',
          position: 'relative'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
            Export Orders
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.5rem',
              cursor: 'pointer',
              color: '#6b7280'
            }}
          >
            <X size={24} />
          </button>
        </div>

        {/* Form Fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
          {/* Start Date */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem', color: '#374151' }}>
              Order Date Start *
            </label>
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                boxSizing: 'border-box',
                fontFamily: 'inherit'
              }}
            />
          </div>

          {/* End Date */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem', color: '#374151' }}>
              Order Date End *
            </label>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                boxSizing: 'border-box',
                fontFamily: 'inherit'
              }}
            />
          </div>

          {/* Status Filter */}
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem', color: '#374151' }}>
              Status (Optional)
            </label>
            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                boxSizing: 'border-box',
                fontFamily: 'inherit'
              }}
            >
              <option value="">All Status</option>
              <option value="unpaid">Unpaid (Utang)</option>
              <option value="paid">Paid (Sudah Bayar)</option>
            </select>
          </div>
        </div>

        {/* Modal Actions */}
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            disabled={loading}
            style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: '#e5e7eb',
              color: '#374151',
              border: 'none',
              borderRadius: '0.375rem',
              fontWeight: 500,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.5 : 1
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1.5rem',
              backgroundColor: '#10b981',
              color: 'white',
              border: 'none',
              borderRadius: '0.375rem',
              fontWeight: 500,
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.5 : 1
            }}
          >
            <Download size={18} />
            {loading ? 'Exporting...' : 'Download'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportOrdersModal;
