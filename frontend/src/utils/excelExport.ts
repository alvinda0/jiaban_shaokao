import * as XLSX from 'xlsx'

export interface OrderItem {
  product_name: string
  qty: number
  unit_price: number
  line_total: number
}

export interface OrderDetail {
  order_id: string
  order_number: string
  date: string
  order_time: string
  table_id: string | null
  table_name: string | null
  discount: number
  service_charge: number
  tax: number
  complimentary: number
  is_complimentary: boolean
  complimentary_reason?: string
  total_revenue: number
  grand_total: number
  is_split: boolean
  bills?: Array<{
    bill_id: string
    bill_number: number
    label: string | null
    subtotal: number
    discount_total: number
    complimentary_total: number
    service_charge_total: number
    tax_total: number
    grand_total: number
    status: string
    is_complimentary_payment: boolean
    items: OrderItem[]
  }>
  items: OrderItem[]
}

export interface DailyRevenueData {
  date: string
  order_count: number
  total_revenue: number
  subtotal: number
  discount_total: number
  service_charge: number
  tax_total: number
  complimentary_total: number
}

export interface PeriodInfo {
  date_from: string
  date_to: string
}

// Helper to convert to UTC+7 (WIB)
// function convertToWIB(dateTimeStr: string): string {
//   if (!dateTimeStr) return ''
//   try {
//     const date = new Date(dateTimeStr)
//     // Add 7 hours for UTC+7
//     date.setHours(date.getHours() + 7)
//     const hours = String(date.getHours()).padStart(2, '0')
//     const minutes = String(date.getMinutes()).padStart(2, '0')
//     return `${hours}:${minutes}`
//   } catch (e) {
//     return dateTimeStr
//   }
// }

// Helper to format nominal without .00
function formatNominal(value: number): number | string {
  if (Number.isInteger(value)) {
    return value
  }
  const rounded = Math.round(value * 100) / 100
  if (rounded === Math.floor(rounded)) {
    return Math.floor(rounded)
  }
  return rounded
}

// Helper to format qty (integer only)
function formatQty(value: number): number {
  return Math.round(value)
}

// Helper to extract date only
function extractDateOnly(dateStr: string): string {
  return dateStr.split('T')[0] || dateStr.split(' ')[0]
}

export function exportDailyRevenueToExcel(
  drData: DailyRevenueData[],
  period: PeriodInfo
) {
  if (drData.length === 0) {
    alert('Tidak ada data untuk diunduh')
    return
  }

  // Create workbook
  const wb = XLSX.utils.book_new()

  // Prepare data
  const wsData: (string | number)[][] = [
    ['LAPORAN PENDAPATAN HARIAN'],
    [`Periode: ${period.date_from} - ${period.date_to}`],
    [],
    ['Tanggal', 'Pesanan', 'Subtotal Item', 'Diskon', 'Complimentary', 'Biaya Layanan', 'Pajak', 'Pendapatan'],
  ]

  // Add data rows
  drData.forEach((row) => {
    wsData.push([
      extractDateOnly(row.date),
      row.order_count,
      formatNominal(row.subtotal),
      formatNominal(row.discount_total),
      formatNominal(row.complimentary_total),
      formatNominal(row.service_charge),
      formatNominal(row.tax_total),
      formatNominal(row.total_revenue),
    ])
  })

  // Add empty row
  wsData.push([])

  // Add totals row
  wsData.push([
    'TOTAL',
    drData.reduce((sum, row) => sum + row.order_count, 0),
    formatNominal(drData.reduce((sum, row) => sum + row.subtotal, 0)),
    formatNominal(drData.reduce((sum, row) => sum + row.discount_total, 0)),
    formatNominal(drData.reduce((sum, row) => sum + row.complimentary_total, 0)),
    formatNominal(drData.reduce((sum, row) => sum + row.service_charge, 0)),
    formatNominal(drData.reduce((sum, row) => sum + row.tax_total, 0)),
    formatNominal(drData.reduce((sum, row) => sum + row.total_revenue, 0)),
  ])

  // Create worksheet
  const ws = XLSX.utils.aoa_to_sheet(wsData)

  // Set column widths
  ws['!cols'] = [
    { wch: 15 }, // Tanggal
    { wch: 12 }, // Pesanan
    { wch: 18 }, // Subtotal Item
    { wch: 15 }, // Diskon
    { wch: 18 }, // Complimentary
    { wch: 18 }, // Biaya Layanan
    { wch: 12 }, // Pajak
    { wch: 18 }, // Pendapatan
  ]

  // Set row heights
  ws['!rows'] = [
    { hpx: 24 }, // Title row
    { hpx: 20 }, // Period row
    { hpx: 10 }, // Empty row
    { hpx: 24 }, // Header row
  ]

  // Helper to create border object
  const createBorder = (style: string = 'thin', color: string = '000000') => ({
    top: { style, color: { rgb: color } },
    bottom: { style, color: { rgb: color } },
    left: { style, color: { rgb: color } },
    right: { style, color: { rgb: color } },
  })

  // Apply styling - Title row
  const titleStyle = {
    font: { bold: true, size: 14, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '1F2937' } },
    alignment: { horizontal: 'left' as const, vertical: 'center' as const },
    border: createBorder('thin', '000000'),
  }

  const titleCell = ws['A1']
  if (titleCell) {
    titleCell.s = titleStyle
  }

  // Apply styling - Period row
  const periodStyle = {
    font: { size: 11, italic: true, color: { rgb: '666666' } },
    alignment: { horizontal: 'left' as const, vertical: 'center' as const },
  }

  const periodCell = ws['A2']
  if (periodCell) {
    periodCell.s = periodStyle
  }

  // Apply styling - Header row (row 3, 0-indexed)
  const headerStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, size: 11 },
    fill: { fgColor: { rgb: '374151' } },
    alignment: { horizontal: 'center' as const, vertical: 'center' as const, wrapText: true },
    border: createBorder('thin', '000000'),
  }

  for (let col = 0; col < 7; col++) {
    const cellRef = XLSX.utils.encode_cell({ r: 3, c: col })
    if (ws[cellRef]) {
      ws[cellRef].s = headerStyle
    }
  }

  // Apply styling and format - Data rows
  const dataRowStyle = {
    alignment: { horizontal: 'right' as const, vertical: 'center' as const },
    border: createBorder('thin', 'E5E7EB'),
    numFmt: '#,##0.00',
  }

  const dataRowLeftStyle = {
    alignment: { horizontal: 'left' as const, vertical: 'center' as const },
    border: createBorder('thin', 'E5E7EB'),
  }

  for (let row = 4; row < 4 + drData.length; row++) {
    for (let col = 0; col < 8; col++) {
      const cellRef = XLSX.utils.encode_cell({ r: row, c: col })
      if (ws[cellRef]) {
        if (col === 0) {
          ws[cellRef].s = dataRowLeftStyle
        } else {
          ws[cellRef].s = dataRowStyle
          ws[cellRef].z = '#,##0.00'
        }
      }
    }
  }

  // Apply styling and format - Total row
  const totalRowIndex = 4 + drData.length + 1

  const totalStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, size: 11 },
    fill: { fgColor: { rgb: '1F2937' } },
    alignment: { horizontal: 'right' as const, vertical: 'center' as const },
    border: createBorder('medium', '000000'),
    numFmt: '#,##0.00',
  }

  const totalLeftStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, size: 11 },
    fill: { fgColor: { rgb: '1F2937' } },
    alignment: { horizontal: 'left' as const, vertical: 'center' as const },
    border: createBorder('medium', '000000'),
  }

  for (let col = 0; col < 8; col++) {
    const cellRef = XLSX.utils.encode_cell({ r: totalRowIndex, c: col })
    if (ws[cellRef]) {
      if (col === 0) {
        ws[cellRef].s = totalLeftStyle
      } else {
        ws[cellRef].s = totalStyle
        ws[cellRef].z = '#,##0.00'
      }
    }
  }

  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(wb, ws, 'Pendapatan Harian')

  // Generate file name with current date
  const timestamp = new Date().toISOString().split('T')[0]
  const finalFileName = `Pendapatan_Harian_${timestamp}.xlsx`

  // Write file
  XLSX.writeFile(wb, finalFileName)
}

export function exportDailyRevenueWithDetails(
  drData: DailyRevenueData[],
  orderDetails: OrderDetail[],
  period: PeriodInfo
) {
  if (drData.length === 0) {
    alert('Tidak ada data untuk diunduh')
    return
  }

  // Create workbook
  const wb = XLSX.utils.book_new()

  // Extract date only
  const extractDateOnly = (dateStr: string): string => {
    return dateStr.split('T')[0] || dateStr.split(' ')[0]
  }

  // Extract time only
  // ===== SHEET 1: RINGKASAN HARIAN =====
  const summaryData: (string | number)[][] = [
    ['LAPORAN PENDAPATAN HARIAN'],
    [`Periode: ${period.date_from} - ${period.date_to}`],
    [],
    ['Tanggal', 'Pesanan', 'Subtotal Item', 'Diskon', 'Complimentary', 'Biaya Layanan', 'Pajak', 'Pendapatan'],
  ]

  drData.forEach((row) => {
    summaryData.push([
      extractDateOnly(row.date),
      row.order_count,
      formatNominal(row.subtotal),
      formatNominal(row.discount_total),
      formatNominal(row.complimentary_total),
      formatNominal(row.service_charge),
      formatNominal(row.tax_total),
      formatNominal(row.total_revenue),
    ])
  })

  summaryData.push([])
  summaryData.push([
    'TOTAL',
    drData.reduce((sum, row) => sum + row.order_count, 0),
    formatNominal(drData.reduce((sum, row) => sum + row.subtotal, 0)),
    formatNominal(drData.reduce((sum, row) => sum + row.discount_total, 0)),
    formatNominal(drData.reduce((sum, row) => sum + row.complimentary_total, 0)),
    formatNominal(drData.reduce((sum, row) => sum + row.service_charge, 0)),
    formatNominal(drData.reduce((sum, row) => sum + row.tax_total, 0)),
    formatNominal(drData.reduce((sum, row) => sum + row.total_revenue, 0)),
  ])

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData)
  wsSummary['!cols'] = [
    { wch: 15 }, // Tanggal
    { wch: 12 }, // Pesanan
    { wch: 18 }, // Subtotal Item
    { wch: 15 }, // Diskon
    { wch: 18 }, // Complimentary
    { wch: 18 }, // Biaya Layanan
    { wch: 12 }, // Pajak
    { wch: 18 }, // Pendapatan
  ]

  wsSummary['!rows'] = [
    { hpx: 24 }, // Title
    { hpx: 20 }, // Period
    { hpx: 10 }, // Empty
    { hpx: 24 }, // Header
  ]

  // Apply summary styling
  applyExcelStyling(wsSummary, summaryData.length, 8)

  // Add summary sheet
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan')

  // ===== SHEET 2: DETAIL PESANAN (hanya jika ada data) =====
  if (orderDetails.length > 0) {
    const detailData: (string | number)[][] = [
      ['DETAIL PESANAN HARIAN'],
      [`Periode: ${period.date_from} - ${period.date_to}`],
      [],
    ]

    // Group by date
    const groupedByDate = orderDetails.reduce((acc, order) => {
      const date = extractDateOnly(order.date)
      if (!acc[date]) acc[date] = []
      acc[date].push(order)
      return acc
    }, {} as Record<string, OrderDetail[]>)

    // Build detail rows
    Object.keys(groupedByDate).sort().forEach((date) => {
      const ordersForDate = groupedByDate[date]
      
      // Add date header
      detailData.push([`Tanggal: ${date}`, '', '', '', '', '', '', '', '', '', ''])
      detailData.push(['Pesanan #', 'Meja', 'Item', 'Qty', 'Harga', 'Total', 'Diskon', 'Biaya Layanan', 'Pajak', 'Revenue', 'Keterangan'])

      // Add orders
      ordersForDate.forEach((order) => {
        const tableName = order.table_name || '-'
        
        // Build keterangan
        let keterangan = ''
        if (order.is_split) {
          keterangan = 'Split'
          if (order.is_complimentary) {
            keterangan += ' + Complimentary'
          }
        } else if (order.is_complimentary) {
          keterangan = 'Complimentary'
        }
        
        order.items.forEach((item, idx) => {
          if (idx === 0) {
            // First item - include order info
            detailData.push([
              order.order_number,
              tableName,
              item.product_name,
              formatQty(item.qty),
              formatNominal(item.unit_price),
              formatNominal(item.line_total),
              formatNominal(order.discount),
              formatNominal(order.service_charge),
              formatNominal(order.tax),
              formatNominal(order.total_revenue),
              keterangan,
            ])
          } else {
            // Subsequent items - only product info
            detailData.push([
              '',
              '',
              item.product_name,
              formatQty(item.qty),
              formatNominal(item.unit_price),
              formatNominal(item.line_total),
              '',
              '',
              '',
              '',
              '',
            ])
          }
        })

        // Order subtotal
        detailData.push([
          '',
          '',
          '',
          '',
          '',
          'Subtotal:',
          formatNominal(order.grand_total),
          '',
          '',
          '',
          '',
          '',
        ])
        
        // If split, add bill details
        if (order.is_split && order.bills && order.bills.length > 0) {
          order.bills.forEach((bill) => {
            let billKeterangan = `Split ${bill.bill_number}`
            if (bill.label) {
              billKeterangan += ` (${bill.label})`
            }
            if (bill.is_complimentary_payment) {
              billKeterangan = 'Complimentary'
            }
            
            detailData.push([
              '',
              '',
              billKeterangan,
              '',
              '',
              '',
              formatNominal(bill.discount_total),
              formatNominal(bill.service_charge_total),
              formatNominal(bill.tax_total),
              formatNominal(bill.grand_total),
              bill.is_complimentary_payment ? 'Complimentary' : '',
            ])
          })
        }
        
        detailData.push([])
      })
    })

    const wsDetail = XLSX.utils.aoa_to_sheet(detailData)
    wsDetail['!cols'] = [
      { wch: 12 }, // Pesanan #
      { wch: 12 }, // Meja
      { wch: 25 }, // Item
      { wch: 8 },  // Qty
      { wch: 12 }, // Harga
      { wch: 12 }, // Total
      { wch: 12 }, // Diskon
      { wch: 12 }, // Biaya Layanan
      { wch: 12 }, // Pajak
      { wch: 12 }, // Revenue
      { wch: 15 }, // Keterangan
    ]

    // Apply detail styling
    applyDetailExcelStyling(wsDetail, detailData.length)

    // Add detail sheet
    XLSX.utils.book_append_sheet(wb, wsDetail, 'Detail Pesanan')
  }

  // Generate file name with current date
  const timestamp = new Date().toISOString().split('T')[0]
  const finalFileName = `Pendapatan_Harian_${timestamp}.xlsx`

  // Write file
  XLSX.writeFile(wb, finalFileName)
}

// Helper function to apply styling
function applyExcelStyling(ws: XLSX.WorkSheet, totalRows: number, totalCols: number) {
  const createBorder = (style: string = 'thin', color: string = '000000') => ({
    top: { style, color: { rgb: color } },
    bottom: { style, color: { rgb: color } },
    left: { style, color: { rgb: color } },
    right: { style, color: { rgb: color } },
  })

  // Title
  const titleCell = ws['A1']
  if (titleCell) {
    titleCell.s = {
      font: { bold: true, size: 14, color: { rgb: 'FFFFFF' } },
      fill: { fgColor: { rgb: '1F2937' } },
      alignment: { horizontal: 'left' as const, vertical: 'center' as const },
    }
  }

  // Header row (row 3)
  const headerStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, size: 11 },
    fill: { fgColor: { rgb: '374151' } },
    alignment: { horizontal: 'center' as const, vertical: 'center' as const },
    border: createBorder('thin', '000000'),
  }

  for (let col = 0; col < totalCols; col++) {
    const cellRef = XLSX.utils.encode_cell({ r: 3, c: col })
    if (ws[cellRef]) {
      ws[cellRef].s = headerStyle
    }
  }

  // Data rows formatting
  const dataRowStyle = {
    alignment: { horizontal: 'right' as const, vertical: 'center' as const },
    border: createBorder('thin', 'E5E7EB'),
    numFmt: '#,##0.00',
  }

  for (let row = 4; row < totalRows - 1; row++) {
    for (let col = 1; col < totalCols; col++) {
      const cellRef = XLSX.utils.encode_cell({ r: row, c: col })
      if (ws[cellRef]) {
        ws[cellRef].s = dataRowStyle
        ws[cellRef].z = '#,##0.00'
      }
    }
  }

  // Total row
  const totalStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, size: 11 },
    fill: { fgColor: { rgb: '1F2937' } },
    alignment: { horizontal: 'right' as const, vertical: 'center' as const },
    border: createBorder('medium', '000000'),
    numFmt: '#,##0.00',
  }

  const lastRow = totalRows - 1
  for (let col = 0; col < totalCols; col++) {
    const cellRef = XLSX.utils.encode_cell({ r: lastRow, c: col })
    if (ws[cellRef]) {
      ws[cellRef].s = totalStyle
      ws[cellRef].z = '#,##0.00'
    }
  }
}

function applyDetailExcelStyling(ws: XLSX.WorkSheet, totalRows: number) {
  // Title
  const titleCell = ws['A1']
  if (titleCell) {
    titleCell.s = {
      font: { bold: true, size: 14, color: { rgb: 'FFFFFF' } },
      fill: { fgColor: { rgb: '1F2937' } },
      alignment: { horizontal: 'left' as const, vertical: 'center' as const },
    }
  }

  // Format number columns
  for (let row = 0; row < totalRows; row++) {
    for (let col = 4; col <= 9; col++) {
      const cellRef = XLSX.utils.encode_cell({ r: row, c: col })
      if (ws[cellRef] && typeof ws[cellRef].v === 'number') {
        ws[cellRef].z = '#,##0.00'
      }
    }
  }
}
