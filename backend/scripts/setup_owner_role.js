/**
 * Setup script untuk Owner Role
 * Run: node scripts/setup_owner_role.js
 */

require('dotenv').config();
const { pool } = require('../src/config/db');

const setup = async () => {
  const client = await pool.connect();

  try {
    console.log('🔧 Setting up Owner Role...\n');

    // 1. Add owner role
    console.log('1️⃣  Adding owner role...');
    await client.query(`
      INSERT INTO roles (name) VALUES ('owner')
      ON CONFLICT (name) DO NOTHING;
    `);
    console.log('✅ Owner role added/verified\n');

    // 2. Check if user_stores table exists
    console.log('2️⃣  Checking user_stores table...');
    const tableResult = await client.query(`
      SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'user_stores'
      );
    `);

    if (!tableResult.rows[0].exists) {
      console.log('   Creating user_stores table...');
      await client.query(`
        CREATE TABLE user_stores (
          user_id    UUID NOT NULL,
          store_id   UUID NOT NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

          PRIMARY KEY (user_id, store_id),
          CONSTRAINT fk_us_user  FOREIGN KEY (user_id)  REFERENCES users(id)  ON UPDATE CASCADE ON DELETE CASCADE,
          CONSTRAINT fk_us_store FOREIGN KEY (store_id) REFERENCES stores(id) ON UPDATE CASCADE ON DELETE CASCADE
        );

        CREATE INDEX idx_user_stores_user_id ON user_stores(user_id);
        CREATE INDEX idx_user_stores_store_id ON user_stores(store_id);
      `);
      console.log('✅ user_stores table created\n');
    } else {
      console.log('✅ user_stores table already exists\n');
    }

    // 3. Display current roles
    console.log('3️⃣  Current roles:');
    const rolesResult = await client.query('SELECT id, name FROM roles ORDER BY name');
    rolesResult.rows.forEach(role => {
      console.log(`   - ${role.name} (${role.id})`);
    });
    console.log();

    // 4. Display instructions
    console.log('📋 Setup Complete! Next steps:');
    console.log('');
    console.log('To create an owner user:');
    console.log('  POST /api/users');
    console.log('  {');
    console.log('    "name": "Owner Name",');
    console.log('    "email": "owner@example.com",');
    console.log('    "password": "password123",');
    console.log('    "role_id": "<owner_role_id>",');
    console.log('    "store_id": null');
    console.log('  }');
    console.log('');
    console.log('To assign stores to owner:');
    console.log('  POST /api/users/<owner_id>/stores/<store_id>');
    console.log('');
    console.log('To view owner\'s stores:');
    console.log('  GET /api/users/<owner_id>/stores');
    console.log('');
    console.log('For more info, see docs/OWNER_ROLE.md');
    console.log('');

  } catch (err) {
    console.error('❌ Setup failed:', err);
  } finally {
    client.release();
    await pool.end();
    process.exit(0);
  }
};

setup();
