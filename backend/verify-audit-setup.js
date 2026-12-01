/**
 * Verifikasi audit log table sudah tercreate
 */
const { pool } = require('./src/config/db');

async function verify() {
  try {
    console.log('🔍 Verifying audit_logs table setup...\n');

    // Check table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'audit_logs'
      );
    `);

    if (tableCheck.rows[0].exists) {
      console.log('✅ Table audit_logs exists\n');

      // Check columns
      const columnsCheck = await pool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'audit_logs'
        ORDER BY ordinal_position;
      `);

      console.log('📋 Columns:');
      columnsCheck.rows.forEach(col => {
        console.log(`  ✓ ${col.column_name} (${col.data_type})`);
      });

      console.log('\n📊 Table Statistics:');
      const countCheck = await pool.query('SELECT COUNT(*) FROM audit_logs;');
      console.log(`  Total records: ${countCheck.rows[0].count}`);

      // Check indexes
      const indexCheck = await pool.query(`
        SELECT indexname FROM pg_indexes 
        WHERE tablename = 'audit_logs';
      `);
      console.log(`\n🔑 Indexes (${indexCheck.rows.length}):`);
      indexCheck.rows.forEach(idx => {
        console.log(`  ✓ ${idx.indexname}`);
      });

      console.log('\n✅ Audit log system is ready!\n');
      console.log('📝 Next steps:');
      console.log('1. Test public order creation: node test-audit.js');
      console.log('2. Check audit logs via API: GET /api/audit-logs?username=customer');
      console.log('3. View customer activity: SELECT * FROM audit_logs WHERE username = \'customer\';');
    } else {
      console.log('❌ Table audit_logs NOT found\n');
      console.log('⚠️  Run migration first: node src/migrations/auto-migrate.js');
    }

    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    await pool.end();
    process.exit(1);
  }
}

verify();
