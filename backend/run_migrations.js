const fs = require('fs');
const path = require('path');
const { pool } = require('./src/config/db');

async function runMigrations() {
  const migrationsDir = path.join(__dirname, 'src', 'migrations');
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
  
  console.log(`Found ${files.length} migration files`);
  
  for (const file of files) {
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf8');
    
    try {
      await pool.query(sql);
      console.log(`✅ ${file}`);
    } catch (err) {
      console.log(`⚠️  ${file}: ${err.message.substring(0, 80)}`);
    }
  }
  
  console.log('✅ Migrations completed');
  process.exit(0);
}

runMigrations().catch(err => {
  console.error('Migration error:', err);
  process.exit(1);
});
