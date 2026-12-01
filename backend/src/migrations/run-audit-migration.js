/**
 * Run audit log migration
 */
const { pool } = require('../config/db');

const auditLogMigration = `
-- Create audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT,
  username VARCHAR(255),
  user_role VARCHAR(50),
  action VARCHAR(10),
  resource_type VARCHAR(100),
  resource_id BIGINT,
  endpoint VARCHAR(500),
  ip_address VARCHAR(45),
  user_agent TEXT,
  device_type VARCHAR(50),
  old_data JSONB,
  new_data JSONB,
  changes JSONB,
  status_code INTEGER,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_ip_address ON audit_logs(ip_address);
CREATE INDEX IF NOT EXISTS idx_audit_logs_username ON audit_logs(username);
`;

async function runMigration() {
  const client = await pool.connect();
  
  try {
    console.log('🚀 Running audit log migration...\n');
    
    await client.query(auditLogMigration);
    
    console.log('✅ Audit log migration completed successfully!\n');
    
    // Verify table was created
    const result = await client.query(`
      SELECT COUNT(*) FROM information_schema.tables 
      WHERE table_name = 'audit_logs'
    `);
    
    if (result.rows[0].count > 0) {
      console.log('✅ Table audit_logs verified\n');
      
      // Show columns
      const columns = await client.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'audit_logs'
        ORDER BY ordinal_position
      `);
      
      console.log('📋 Created columns:');
      columns.rows.forEach((col, idx) => {
        console.log(`  ${idx + 1}. ${col.column_name} (${col.data_type})`);
      });
      
      console.log('\n✅ Audit log system is ready!');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration error:', error.message);
    process.exit(1);
  } finally {
    client.release();
  }
}

// Run if called directly
if (require.main === module) {
  runMigration();
}

module.exports = { runMigration };
