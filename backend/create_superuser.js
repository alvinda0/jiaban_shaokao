const bcrypt = require('bcryptjs');
const { pool } = require('./src/config/db');

async function createSuperuser() {
  try {
    // Get superuser role ID
    const roleResult = await pool.query('SELECT id FROM roles WHERE name = $1', ['superuser']);
    const roleId = roleResult.rows[0]?.id;
    
    if (!roleId) {
      console.error('❌ Superuser role not found');
      process.exit(1);
    }
    
    // Hash password
    const password = 'password123';
    const hashed = await bcrypt.hash(password, 10);
    
    // Insert superuser
    await pool.query(
      'INSERT INTO users (name, email, password, role_id) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password',
      ['Superuser', 'superuser@example.com', hashed, roleId]
    );
    
    console.log('✅ Superuser created: superuser@example.com / password123');
  } catch (err) {
    console.error('Error:', err.message);
  }
  
  process.exit(0);
}

createSuperuser();
