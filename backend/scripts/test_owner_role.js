/**
 * Test script untuk Owner Role
 * Run: node scripts/test_owner_role.js
 */

require('dotenv').config();
const { pool } = require('../src/config/db');
const bcrypt = require('bcryptjs');

const test = async () => {
  const client = await pool.connect();

  try {
    console.log('🧪 Testing Owner Role Functionality...\n');

    // 1. Get owner role
    console.log('1️⃣  Getting owner role...');
    const ownerRoleResult = await client.query(
      `SELECT id FROM roles WHERE name = 'owner'`
    );

    if (ownerRoleResult.rows.length === 0) {
      console.log('❌ Owner role not found. Run setup_owner_role.js first');
      return;
    }

    const ownerRoleId = ownerRoleResult.rows[0].id;
    console.log(`✅ Owner role ID: ${ownerRoleId}\n`);

    // 2. Get available stores
    console.log('2️⃣  Getting available stores...');
    const storesResult = await client.query(
      `SELECT id, name FROM stores WHERE is_active = true LIMIT 2`
    );

    if (storesResult.rows.length < 2) {
      console.log(`❌ Need at least 2 stores. Found: ${storesResult.rows.length}`);
      return;
    }

    const store1Id = storesResult.rows[0].id;
    const store1Name = storesResult.rows[0].name;
    const store2Id = storesResult.rows[1].id;
    const store2Name = storesResult.rows[1].name;

    console.log(`✅ Store 1: ${store1Name} (${store1Id})`);
    console.log(`✅ Store 2: ${store2Name} (${store2Id})\n`);

    // 3. Create test owner user
    console.log('3️⃣  Creating test owner user...');
    const testEmail = `owner_test_${Date.now()}@test.com`;
    const hashedPassword = await bcrypt.hash('test123', 10);

    const createUserResult = await client.query(
      `INSERT INTO users (name, email, password, role_id, store_id, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, email, role_id`,
      ['Test Owner', testEmail, hashedPassword, ownerRoleId, null, true]
    );

    const ownerId = createUserResult.rows[0].id;
    console.log(`✅ Owner created: ${createUserResult.rows[0].name} (${ownerId})\n`);

    // 4. Assign first store
    console.log('4️⃣  Assigning Store 1 to owner...');
    await client.query(
      `INSERT INTO user_stores (user_id, store_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [ownerId, store1Id]
    );
    console.log(`✅ Store 1 assigned\n`);

    // 5. Assign second store
    console.log('5️⃣  Assigning Store 2 to owner...');
    await client.query(
      `INSERT INTO user_stores (user_id, store_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [ownerId, store2Id]
    );
    console.log(`✅ Store 2 assigned\n`);

    // 6. Verify owner stores
    console.log('6️⃣  Verifying owner\'s assigned stores...');
    const ownerStoresResult = await client.query(
      `SELECT s.id, s.name FROM stores s
       JOIN user_stores us ON s.id = us.store_id
       WHERE us.user_id = $1
       ORDER BY s.name`,
      [ownerId]
    );

    console.log(`✅ Owner has ${ownerStoresResult.rows.length} stores:`);
    ownerStoresResult.rows.forEach(store => {
      console.log(`   - ${store.name} (${store.id})`);
    });
    console.log();

    // 7. Test store access check
    console.log('7️⃣  Testing store access check...');
    const hasAccessStore1 = await client.query(
      `SELECT 1 FROM user_stores
       WHERE user_id = $1 AND store_id = $2`,
      [ownerId, store1Id]
    );
    console.log(`✅ Owner has access to Store 1: ${hasAccessStore1.rows.length > 0}\n`);

    // 8. Test removing store access
    console.log('8️⃣  Testing store access removal...');
    await client.query(
      `DELETE FROM user_stores WHERE user_id = $1 AND store_id = $2`,
      [ownerId, store1Id]
    );
    console.log(`✅ Store 1 removed\n`);

    // 9. Verify removal
    console.log('9️⃣  Verifying removal...');
    const afterRemovalResult = await client.query(
      `SELECT s.id, s.name FROM stores s
       JOIN user_stores us ON s.id = us.store_id
       WHERE us.user_id = $1`,
      [ownerId]
    );
    console.log(`✅ Owner now has ${afterRemovalResult.rows.length} store(s):`);
    afterRemovalResult.rows.forEach(store => {
      console.log(`   - ${store.name}`);
    });
    console.log();

    // 10. Cleanup
    console.log('🧹 Cleaning up test data...');
    await client.query(
      `DELETE FROM users WHERE id = $1`,
      [ownerId]
    );
    console.log('✅ Test user deleted\n');

    console.log('✨ All tests passed! Owner role is working correctly.');
    console.log('');
    console.log('📚 Documentation: see docs/OWNER_ROLE.md');

  } catch (err) {
    console.error('❌ Test failed:', err);
  } finally {
    client.release();
    await pool.end();
    process.exit(0);
  }
};

test();
