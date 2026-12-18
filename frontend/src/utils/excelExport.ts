import * as XLSX from 'xlsx'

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

  // Extract date only (remove time if present)
  const extractDateOnly = (dateStr: string): string => {
    return dateStr.split('T')[0] || dateStr.split(' ')[0]
  }

  // Prepare data
  const wsData: (string | number)[][] = [
    ['LAPORAN PENDAPATAN HARIAN'],
    [`Periode: ${period.date_from} - ${period.date_to}`],
    [],
    ['Tanggal', 'Subtotal Item', 'Diskon', 'Complimentary', 'Biaya Layanan', 'Pajak', 'Pendapatan'],
  ]

  // Add data rows
  drData.forEach((row) => {
    wsData.push([
      extractDateOnly(row.date),
      row.subtotal,
      row.discount_total,
      row.complimentary_total,
      row.service_charge,
      row.tax_total,
      row.total_revenue,
    ])
  })

  // Add empty row
  wsData.push([])

  // Add totals row
  wsData.push([
    'TOTAL',
    drData.reduce((sum, row) => sum + row.subtotal, 0),
    drData.reduce((sum, row) => sum + row.discount_total, 0),
    drData.reduce((sum, row) => sum + row.complimentary_total, 0),
    drData.reduce((sum, row) => sum + row.service_charge, 0),
    drData.reduce((sum, row) => sum + row.tax_total, 0),
    drData.reduce((sum, row) => sum + row.total_revenue, 0),
  ])

  // Create worksheet
  const ws = XLSX.utils.aoa_to_sheet(wsData)

  // Set column widths
  ws['!cols'] = [
    { wch: 15 }, // Tanggal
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
    for (let col = 0; col < 7; col++) {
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

  for (let col = 0; col < 7; col++) {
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
