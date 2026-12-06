const { pool } = require('./src/config/db');

async function checkUsers() {
  try {
    console.log('Checking users table...');
    const result = await pool.query('SELECT id, email, role_id FROM users LIMIT 5');
    console.log('Users found:', result.rowCount);
    console.log(result.rows);
    
    console.log('\nChecking roles...');
    const roles = await pool.query('SELECT * FROM roles');
    console.log('Roles:', roles.rows);
  } catch (err) {
    console.error('Error:', err.message);
  }
  
  process.exit(0);
}

checkUsers();
