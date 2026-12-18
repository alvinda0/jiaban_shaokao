const { pool } = require('../config/db');

console.log('✅ ReportModel loaded - Timezone bug fix v2.0 (2026-11-28)');

class ReportModel {
  static async getProfitLossReport(store_id, filters = {}) {
    const { date_from, date_to } = filters;
    // NOTE: opened_at/closed_at stored as timestamp WITHOUT timezone (naive/local time)
    // Don't use AT TIME ZONE - dates are already in local time
    const dateFilter = `DATE(COALESCE(o.closed_at, o.opened_at)) BETWEEN $2 AND $3`;
    const params = [store_id, date_from, date_to];

    try {
      // A. PENDAPATAN
      // Get subtotal from order items
      const subtotalQuery = `
        SELECT SUM(oi.line_total) as subtotal
        FROM order_items oi
        INNER JOIN orders o ON oi.order_id = o.id
        WHERE o.store_id = $1 AND o.status = 'paid' AND oi.status != 'void' AND ${dateFilter}
      `;
      
      const subtotalResult = await pool.query(subtotalQuery, params);
      const subtotal = parseFloat(subtotalResult.rows[0]?.subtotal || 0);

      // Get order aggregates
      const revenueQuery = `
        SELECT 
          COUNT(DISTINCT o.id) as order_count,
          SUM(o.discount_total) as discount_total,
          SUM(o.service_charge_total) as service_charge,
          SUM(o.tax_total) as tax_total,
          SUM(o.grand_total) as total_revenue
        FROM orders o
        WHERE o.store_id = $1 AND o.status = 'paid' AND ${dateFilter}
      `;

      const revenueResult = await pool.query(revenueQuery, params);
      const totalRevenue = revenueResult.rows[0] || {};
      
      console.log('🔍 Revenue Query Result:', {
        query: revenueQuery,
        params,
        result: totalRevenue,
        subtotal
      });

      // Get actual discount from order_discounts table
      const actualDiscountQuery = `
        SELECT SUM(amount) as total_discount
        FROM order_discounts od
        INNER JOIN orders o ON od.order_id = o.id
        WHERE o.store_id = $1 AND o.status = 'paid' AND ${dateFilter}
      `;
      
      const discountResult = await pool.query(actualDiscountQuery, params);
      const actualDiscount = parseFloat(discountResult.rows[0]?.total_discount || 0);

      // Get complimentary from payments with COMPLIMENTARY method
      const complimentaryQuery = `
        SELECT SUM(p.amount) as total_complimentary
        FROM payments p
        INNER JOIN orders o ON p.order_id = o.id
        INNER JOIN payment_methods pm ON p.payment_method_id = pm.id
        WHERE o.store_id = $1 AND o.status = 'paid' 
        AND LOWER(COALESCE(pm.code, '')) IN ('complimentary', 'gratis')
        AND ${dateFilter}
      `;

      const complimentaryResult = await pool.query(complimentaryQuery, params);
      const totalComplimentary = parseFloat(complimentaryResult.rows[0]?.total_complimentary || 0);
      
      console.log('🔍 Complimentary Query Debug:', {
        complimentaryQuery,
        params,
        complimentaryResult: complimentaryResult.rows[0],
        totalComplimentary
      });

      // B. COGS
      const cogsQuery = `
        SELECT 
          SUM(COALESCE(p.cost_price, 0) * oi.qty) as total_cogs,
          SUM(oi.qty) as total_items_sold
        FROM order_items oi
        INNER JOIN orders o ON oi.order_id = o.id
        LEFT JOIN products p ON oi.product_id = p.id
        WHERE o.store_id = $1 AND o.status = 'paid' AND oi.status != 'void' AND ${dateFilter}
      `;

      const cogsResult = await pool.query(cogsQuery, params);
      const cogsData = cogsResult.rows[0] || { total_cogs: 0, total_items_sold: 0 };

      // C. LABA KOTOR
      const totalRevenueWithComplimentary = (totalRevenue.total_revenue || 0) - totalComplimentary;
      const grossProfit = totalRevenueWithComplimentary - (cogsData.total_cogs || 0);
      const grossProfitMargin = totalRevenueWithComplimentary
        ? ((grossProfit / totalRevenueWithComplimentary) * 100).toFixed(2)
        : 0;

      // D. PENGELUARAN
      const discountQuery = `
        SELECT SUM(amount) as total_discount 
        FROM order_discounts od
        INNER JOIN orders o ON od.order_id = o.id
        WHERE o.store_id = $1 AND o.status = 'paid' AND ${dateFilter}
      `;

      const discountExpenseResult = await pool.query(discountQuery, params);
      const discountExpense = parseFloat(discountExpenseResult.rows[0]?.total_discount || 0);

      // Kompayment (Complimentary/Free Items & Orders)
      const compaymentItemQuery = `
        SELECT SUM(COALESCE(oi.line_total, 0)) as total_complimentary
        FROM order_items oi
        INNER JOIN orders o ON oi.order_id = o.id
        WHERE o.store_id = $1 AND o.status = 'paid' AND oi.is_complimentary = true AND ${dateFilter}
      `;

      const compaymentItemResult = await pool.query(compaymentItemQuery, params);
      const totalCompaymentItemExpense = parseFloat(compaymentItemResult.rows[0]?.total_complimentary || 0);

      const totalOperatingExpenses = discountExpense + totalComplimentary + totalCompaymentItemExpense;

      // E. LABA BERSIH
      const netProfit = grossProfit - totalOperatingExpenses;
      const netProfitMargin = totalRevenueWithComplimentary
        ? ((netProfit / totalRevenueWithComplimentary) * 100).toFixed(2)
        : 0;

      // Product Breakdown
      const productQuery = `
        SELECT 
          oi.product_id,
          oi.product_name,
          SUM(oi.qty) as qty_sold,
          oi.unit_price,
          COALESCE(AVG(p.cost_price), 0) as avg_cost_price,
          SUM(oi.line_total) as sales_value,
          SUM(COALESCE(p.cost_price, 0) * oi.qty) as total_cogs,
          (SUM(oi.line_total) - SUM(COALESCE(p.cost_price, 0) * oi.qty)) as product_margin
        FROM order_items oi
        INNER JOIN orders o ON oi.order_id = o.id
        LEFT JOIN products p ON oi.product_id = p.id
        WHERE o.store_id = $1 AND o.status = 'paid' AND oi.status != 'void' AND ${dateFilter}
        GROUP BY oi.product_id, oi.product_name, oi.unit_price
        ORDER BY sales_value DESC
      `;

      const productResult = await pool.query(productQuery, params);

      console.log('📊 Final Report Response:', {
        total_revenue: parseFloat(totalRevenue.total_revenue || 0),
        total_service_charge: parseFloat(totalRevenue.service_charge || 0),
        total_tax: parseFloat(totalRevenue.tax_total || 0),
        order_count: totalRevenue.order_count || 0,
        totalComplimentary,
        total_revenue_with_complimentary: parseFloat((totalRevenue.total_revenue || 0) - totalComplimentary)
      });

      return {
        period: { date_from, date_to },
        A_pendapatan: {
          total_subtotal: subtotal,
          total_discount: parseFloat(actualDiscount),
          total_service_charge: parseFloat(totalRevenue.service_charge || 0),
          total_tax: parseFloat(totalRevenue.tax_total || 0),
          total_revenue: parseFloat(totalRevenue.total_revenue || 0),
          complimentary_amount: parseFloat(totalComplimentary),
          total_revenue_with_complimentary: parseFloat((totalRevenue.total_revenue || 0) - totalComplimentary),
          order_count: totalRevenue.order_count || 0,
        },
        B_harga_pokok_penjualan: {
          total_cogs: parseFloat(cogsData.total_cogs || 0),
          total_items_sold: cogsData.total_items_sold || 0,
          avg_cogs_per_item: cogsData.total_items_sold 
            ? parseFloat((cogsData.total_cogs / cogsData.total_items_sold).toFixed(2))
            : 0,
        },
        C_laba_kotor: {
          laba_kotor: parseFloat(grossProfit.toFixed(2)),
          margin_percentage: parseFloat(grossProfitMargin),
        },
        D_pengeluaran: {
          discount_given: parseFloat((discountExpense).toFixed(2)),
          complimentary: parseFloat((totalComplimentary).toFixed(2)),
          refunds: 0,
          other_expenses: 0,
          total_expenses: parseFloat((totalOperatingExpenses).toFixed(2)),
        },
        E_laba_rugi_bersih: {
          laba_rugi_bersih: parseFloat(netProfit.toFixed(2)),
          margin_percentage: parseFloat(netProfitMargin),
        },
        product_breakdown: productResult.rows.map(row => ({
          product_id: row.product_id,
          product_name: row.product_name,
          qty_sold: row.qty_sold,
          unit_price: parseFloat(row.unit_price),
          avg_cost_price: parseFloat(row.avg_cost_price),
          sales_value: parseFloat(row.sales_value || 0),
          total_cogs: parseFloat(row.total_cogs || 0),
          product_margin: parseFloat(row.product_margin || 0),
          margin_percentage: row.sales_value 
            ? parseFloat(((row.product_margin / row.sales_value) * 100).toFixed(2))
            : 0,
        })),
      };
    } catch (error) {
      console.error('❌ getProfitLossReport error:', error);
      throw error;
    }
  }

  static async getDailyRevenue(store_id, filters = {}) {
    const { date_from, date_to, time_from, time_to } = filters;
    // NOTE: opened_at/closed_at stored as timestamp WITHOUT timezone (naive/local time)
    // Don't use AT TIME ZONE - dates are already in local time
    let dateFilter = `DATE(COALESCE(o.closed_at, o.opened_at)) BETWEEN $2 AND $3`;
    let params = [store_id, date_from, date_to];
    let paramIndex = 4;

    if (time_from) {
      dateFilter += ` AND CAST(COALESCE(o.closed_at, o.opened_at) AS TIME) >= $${paramIndex}::time`;
      params.push(time_from);
      paramIndex++;
    }
    if (time_to) {
      dateFilter += ` AND CAST(COALESCE(o.closed_at, o.opened_at) AS TIME) <= $${paramIndex}::time`;
      params.push(time_to);
      paramIndex++;
    }

    const query = `
      SELECT 
        DATE(COALESCE(o.closed_at, o.opened_at)) as date,
        COUNT(DISTINCT o.id) as order_count,
        (SUM(o.grand_total) - SUM(o.complimentary_amount)) as total_revenue,
        SUM(o.discount_total) as discount_total,
        SUM(o.service_charge_total) as service_charge,
        SUM(o.tax_total) as tax_total,
        SUM(o.complimentary_amount) as complimentary_total
      FROM orders o
      WHERE o.store_id = $1 AND o.status = 'paid' AND ${dateFilter}
      GROUP BY DATE(COALESCE(o.closed_at, o.opened_at))
    `;

    // Separate query for subtotal
    const subtotalQuery = `
      SELECT 
        DATE(COALESCE(o.closed_at, o.opened_at)) as date,
        SUM(oi.line_total) as subtotal
      FROM order_items oi
      INNER JOIN orders o ON oi.order_id = o.id
      WHERE o.store_id = $1 AND o.status = 'paid' AND oi.status != 'void' AND ${dateFilter}
      GROUP BY DATE(COALESCE(o.closed_at, o.opened_at))
    `;

    try {
      const [revenueResult, subtotalResult] = await Promise.all([
        pool.query(query, params),
        pool.query(subtotalQuery, params)
      ]);

      // Merge results
      const subtotalMap = {};
      subtotalResult.rows.forEach(row => {
        subtotalMap[row.date] = parseFloat(row.subtotal || 0);
      });

      return revenueResult.rows.map(row => ({
        date: row.date,
        order_count: parseInt(row.order_count),
        total_revenue: parseFloat(row.total_revenue || 0),
        subtotal: subtotalMap[row.date] || 0,
        discount_total: parseFloat(row.discount_total || 0),
        service_charge: parseFloat(row.service_charge || 0),
        tax_total: parseFloat(row.tax_total || 0),
        complimentary_total: parseFloat(row.complimentary_total || 0),
      }));
    } catch (error) {
      console.error('❌ getDailyRevenue error:', error);
      throw error;
    }
  }

  static async getTopProducts(store_id, filters = {}) {
    const { date_from, date_to, time_from, time_to, limit = 10 } = filters;
    // NOTE: opened_at/closed_at stored as timestamp WITHOUT timezone (naive/local time)
    // Don't use AT TIME ZONE - dates are already in local time
    let dateFilter = `DATE(COALESCE(o.closed_at, o.opened_at)) BETWEEN $2 AND $3`;
    let params = [store_id, date_from, date_to];
    let paramIndex = 4;

    if (time_from) {
      dateFilter += ` AND CAST(COALESCE(o.closed_at, o.opened_at) AS TIME) >= $${paramIndex}::time`;
      params.push(time_from);
      paramIndex++;
    }
    if (time_to) {
      dateFilter += ` AND CAST(COALESCE(o.closed_at, o.opened_at) AS TIME) <= $${paramIndex}::time`;
      params.push(time_to);
      paramIndex++;
    }

    params.push(limit);

    const query = `
      SELECT 
        oi.product_id,
        oi.product_name,
        SUM(oi.qty) as qty_sold,
        oi.unit_price,
        SUM(oi.line_total) as sales_value,
        SUM(COALESCE(p.cost_price, 0) * oi.qty) as total_cogs,
        (SUM(oi.line_total) - SUM(COALESCE(p.cost_price, 0) * oi.qty)) as product_margin
      FROM order_items oi
      INNER JOIN orders o ON oi.order_id = o.id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.store_id = $1 AND o.status = 'paid' AND oi.status != 'void' AND ${dateFilter}
      GROUP BY oi.product_id, oi.product_name, oi.unit_price
      ORDER BY qty_sold DESC
      LIMIT $${paramIndex}
    `;

    try {
      const result = await pool.query(query, params);
      return result.rows.map(row => ({
        product_id: row.product_id,
        product_name: row.product_name,
        qty_sold: row.qty_sold,
        unit_price: parseFloat(row.unit_price),
        sales_value: parseFloat(row.sales_value || 0),
        total_cogs: parseFloat(row.total_cogs || 0),
        product_margin: parseFloat(row.product_margin || 0),
        margin_percentage: row.sales_value 
          ? parseFloat(((row.product_margin / row.sales_value) * 100).toFixed(2))
          : 0,
      }));
    } catch (error) {
      console.error('❌ getTopProducts error:', error);
      throw error;
    }
  }

  static async getDailyOrderDetails(store_id, filters = {}) {
    const { date_from, date_to, time_from, time_to } = filters;
    // NOTE: opened_at/closed_at stored as timestamp WITHOUT timezone (naive/local time)
    // Don't use AT TIME ZONE - dates are already in local time
    let dateFilter = `DATE(COALESCE(o.closed_at, o.opened_at)) BETWEEN $2 AND $3`;
    let params = [store_id, date_from, date_to];
    let paramIndex = 4;

    if (time_from) {
      dateFilter += ` AND CAST(COALESCE(o.closed_at, o.opened_at) AS TIME) >= $${paramIndex}::time`;
      params.push(time_from);
      paramIndex++;
    }
    if (time_to) {
      dateFilter += ` AND CAST(COALESCE(o.closed_at, o.opened_at) AS TIME) <= $${paramIndex}::time`;
      params.push(time_to);
      paramIndex++;
    }

    const query = `
      SELECT 
        o.id as order_id,
        o.order_number,
        DATE(COALESCE(o.closed_at, o.opened_at)) as date,
        COALESCE(o.closed_at, o.opened_at) as order_time,
        o.table_id,
        t.number as table_name,
        o.discount_total,
        o.service_charge_total,
        o.tax_total,
        o.complimentary_amount,
        o.is_complimentary,
        o.complimentary_reason,
        (o.grand_total - o.complimentary_amount) as total_revenue,
        o.grand_total,
        o.is_split,
        json_agg(json_build_object(
          'product_name', oi.product_name,
          'qty', oi.qty,
          'unit_price', oi.unit_price,
          'line_total', oi.line_total
        )) as items
      FROM orders o
      LEFT JOIN tables t ON o.table_id = t.id
      INNER JOIN order_items oi ON o.id = oi.order_id
      WHERE o.store_id = $1 AND o.status = 'paid' AND oi.status != 'void' AND ${dateFilter}
      GROUP BY o.id, o.order_number, DATE(COALESCE(o.closed_at, o.opened_at)), COALESCE(o.closed_at, o.opened_at), 
               o.table_id, t.number, o.discount_total, o.service_charge_total, o.tax_total, 
               o.complimentary_amount, o.is_complimentary, o.complimentary_reason, o.grand_total, o.is_split
      ORDER BY DATE(COALESCE(o.closed_at, o.opened_at)) ASC, COALESCE(o.closed_at, o.opened_at) ASC
    `;

    try {
      const result = await pool.query(query, params);
      
      // Fetch bills separately for each order
      const ordersWithBills = await Promise.all(result.rows.map(async (row) => {
        let bills = [];
        let totalBillsServiceCharge = 0;
        let totalBillsTax = 0;
        let totalBillsDiscount = 0;
        let totalBillsComplimentary = 0;
        
        if (row.is_split) {
          const billsResult = await pool.query(
            `SELECT id as bill_id, bill_number, label, subtotal, discount_total, 
                    service_charge_total, tax_total, grand_total, status
             FROM order_bills 
             WHERE order_id = $1 
             ORDER BY bill_number ASC`,
            [row.order_id]
          );
          
          // For each bill, fetch its items and complimentary info
          bills = await Promise.all(billsResult.rows.map(async (bill) => {
            // Check if this bill was paid with COMPLIMENTARY method
            let isBillComplimentary = false;
            try {
              const paymentResult = await pool.query(
                `SELECT p.payment_method_id, pm.code
                 FROM payments p
                 LEFT JOIN payment_methods pm ON p.payment_method_id = pm.id
                 WHERE p.bill_id = $1
                 LIMIT 1`,
                [bill.bill_id]
              );
              if (paymentResult.rows.length > 0) {
                const pmCode = paymentResult.rows[0].code?.toUpperCase() || '';
                isBillComplimentary = pmCode === 'COMPLIMENTARY';
              }
            } catch (e) {
              // If query fails, just treat as regular payment
              isBillComplimentary = false;
            }
            
            // If bill is NOT complimentary, accumulate its charges
            if (!isBillComplimentary) {
              totalBillsServiceCharge += parseFloat(bill.service_charge_total || 0);
              totalBillsTax += parseFloat(bill.tax_total || 0);
              totalBillsDiscount += parseFloat(bill.discount_total || 0);
            } else {
              // If bill is complimentary, add entire grand_total to complimentary
              totalBillsComplimentary += parseFloat(bill.grand_total || 0);
            }
            
            // Try to fetch items from order_bill_items table (if it exists and has data)
            let billItems = [];
            try {
              const billItemsResult = await pool.query(
                `SELECT oi.product_name, obi.qty, oi.unit_price, 
                        (obi.qty * oi.unit_price) as line_total
                 FROM order_bill_items obi
                 JOIN order_items oi ON obi.order_item_id = oi.id
                 WHERE obi.bill_id = $1
                 ORDER BY oi.product_name ASC`,
                [bill.bill_id]
              );
              billItems = billItemsResult.rows.map(item => ({
                product_name: item.product_name,
                qty: parseInt(item.qty || 0),
                unit_price: parseFloat(item.unit_price || 0),
                line_total: parseFloat(item.line_total || 0)
              }));
            } catch (e) {
              // If order_bill_items doesn't have data, just leave empty
              billItems = [];
            }
            
            // Fetch complimentary info for this bill (if exists)
            let bill_complimentary = 0;
            try {
              const complimentaryResult = await pool.query(
                `SELECT COALESCE(SUM(amount), 0) as total
                 FROM bill_complimentary
                 WHERE bill_id = $1`,
                [bill.bill_id]
              );
              if (complimentaryResult.rows.length > 0) {
                bill_complimentary = parseFloat(complimentaryResult.rows[0].total || 0);
                // Only add to total if bill is not marked as complimentary payment method
                if (!isBillComplimentary) {
                  totalBillsComplimentary += bill_complimentary;
                }
              }
            } catch (e) {
              // bill_complimentary table might not exist, just use 0
              bill_complimentary = 0;
            }
            
            return {
              bill_id: bill.bill_id,
              bill_number: bill.bill_number,
              label: bill.label,
              subtotal: parseFloat(bill.subtotal || 0),
              discount_total: parseFloat(bill.discount_total || 0),
              complimentary_total: bill_complimentary,
              service_charge_total: parseFloat(bill.service_charge_total || 0),
              tax_total: parseFloat(bill.tax_total || 0),
              grand_total: parseFloat(bill.grand_total || 0),
              status: bill.status,
              is_complimentary_payment: isBillComplimentary,
              items: billItems
            };
          }));
        }
        
        return {
          order_id: row.order_id,
          order_number: row.order_number,
          date: row.date,
          order_time: row.order_time,
          table_id: row.table_id,
          table_name: row.table_name,
          discount: row.is_split ? totalBillsDiscount : parseFloat(row.discount_total || 0),
          service_charge: row.is_split ? totalBillsServiceCharge : parseFloat(row.service_charge_total || 0),
          tax: row.is_split ? totalBillsTax : parseFloat(row.tax_total || 0),
          complimentary: row.is_split ? totalBillsComplimentary : parseFloat(row.complimentary_amount || 0),
          is_complimentary: row.is_complimentary,
          complimentary_reason: row.complimentary_reason,
          total_revenue: parseFloat(row.total_revenue || 0),
          grand_total: parseFloat(row.grand_total || 0),
          is_split: row.is_split || false,
          bills: bills,
          items: row.items || [],
        };
      }));
      
      return ordersWithBills;
    } catch (error) {
      console.error('❌ getDailyOrderDetails error:', error);
      throw error;
    }
  }
}

module.exports = ReportModel;
