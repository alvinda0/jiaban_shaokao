/**
 * Script untuk fix password yang double-hashed
 * Masalah: password di-hash di controller, kemudian di-hash lagi di service
 * Solusi: Kita perlu decrypt hash dari database dan re-hash dengan benar
 */

const bcrypt = require('bcryptjs');
const { pool } = require('../src/config/db');

async function fixDoubleHashedPasswords() {
  try {
    console.log('🔍 Fetching all users...');
    const result = await pool.query('SELECT id, email, password FROM users');
    const users = result.rows;
    
    console.log(`Found ${users.length} users to check\n`);
    
    // Karena kita tidak bisa langsung "membuka" hash, kita perlu cara lain
    // Solusi terbaik: minta user untuk reset password mereka
    // Tapi untuk user yang sudah ada, kita bisa generate password baru dan inform user
    
    console.log('⚠️  Double-hash tidak bisa di-reverse (hashing bersifat one-way)');
    console.log('⚠️  Solusi terbaik: User harus reset password mereka\n');
    
    // Alternatif: Generate temporary password untuk tiap user
    console.log('📝 Generating temporary passwords...\n');
    
    const updates = [];
    
    for (const user of users) {
      const tempPassword = Math.random().toString(36).substring(2, 10); // 8 char random
      const hashed = await bcrypt.hash(tempPassword, 10);
      
      await pool.query(
        'UPDATE users SET password = $1 WHERE id = $2',
        [hashed, user.id]
      );
      
      updates.push({
        id: user.id,
        email: user.email,
        tempPassword: tempPassword
      });
      
      console.log(`✅ User: ${user.email}`);
      console.log(`   Temporary Password: ${tempPassword}\n`);
    }
    
    console.log('✨ All passwords reset with temporary passwords!');
    console.log('📧 Please inform users to login with their temporary passwords and change them.\n');
    
    // Print untuk reference
    console.log('📋 User List with Temporary Passwords:');
    console.log(JSON.stringify(updates, null, 2));
    
  } catch (err) {
    console.error('❌ Error:', err);
  } finally {
    await pool.end();
  }
}

fixDoubleHashedPasswords();
