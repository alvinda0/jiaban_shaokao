const { pool } = require('./src/config/db');
require('dotenv').config();

(async () => {
  try {
    const client = await pool.connect();
    
    console.log('\n📋 Checking franchise_products table:\n');
    
    // Check table exists
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'franchise_products'
      );
    `);
    
    if (!tableCheck.rows[0].exists) {
      console.log('✗ Table does not exist');
      client.release();
      process.exit(1);
    }
    
    console.log('✓ Table exists');
    
    // Count records
    const countResult = await client.query('SELECT COUNT(*) FROM franchise_products;');
    console.log(`✓ Total records: ${countResult.rows[0].count}`);
    
    // Show all data
    const allData = await client.query('SELECT * FROM franchise_products ORDER BY created_at DESC LIMIT 5;');
    
    if (allData.rows.length > 0) {
      console.log('\n📊 Last 5 products:\n');
      allData.rows.forEach((row, i) => {
        console.log(`${i + 1}. ID: ${row.id}`);
        console.log(`   Name: ${row.product_name}`);
        console.log(`   Price: Rp${row.price.toLocaleString('id-ID')}`);
        console.log(`   Store ID: ${row.store_id}`);
        console.log(`   Store Name: ${row.store_name || '-'}`);
        console.log(`   Created: ${new Date(row.created_at).toLocaleString('id-ID')}\n`);
      });
    } else {
      console.log('\n✓ No products yet - ready for data!');
    }
    
    client.release();
    process.exit(0);
  } catch (error) {
    console.error('✗ Error:', error.message);
    process.exit(1);
  }
})();
