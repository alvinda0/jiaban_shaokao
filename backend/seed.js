const fs = require('fs');
const { pool } = require('./src/config/db');

async function runSeeds() {
  const sql = fs.readFileSync('./seed_users.sql', 'utf8');
  
  try {
    await pool.query(sql);
    console.log('✅ Seeds completed');
  } catch (err) {
    console.log(`⚠️  Seed error: ${err.message.substring(0, 100)}`);
  }
  
  process.exit(0);
}

runSeeds().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
