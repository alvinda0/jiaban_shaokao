const { pool } = require('../config/db');

/**
 * Auto-migration runner
 * Runs pending migrations that haven't been executed yet
 * This ensures migrations are applied in production environments
 */

const migrations = [
  {
    id: '066_alter_table_type_to_varchar',
    name: 'Convert table_type ENUM to VARCHAR',
    sql: `
      -- Step 1: Create new column with VARCHAR type
      ALTER TABLE tables ADD COLUMN type_new VARCHAR(50);

      -- Step 2: Migrate existing data from ENUM to VARCHAR
      UPDATE tables SET type_new = type::text;

      -- Step 3: Drop old ENUM column
      ALTER TABLE tables DROP COLUMN type;

      -- Step 4: Rename new column to original name
      ALTER TABLE tables RENAME COLUMN type_new TO type;

      -- Step 5: Set NOT NULL constraint and default
      ALTER TABLE tables ALTER COLUMN type SET NOT NULL;
      ALTER TABLE tables ALTER COLUMN type SET DEFAULT 'reguler';

      -- Step 6: Drop the old ENUM type (optional, but cleans up)
      DROP TYPE IF EXISTS table_type;

      -- Step 7: Add index on type column for better query performance
      CREATE INDEX IF NOT EXISTS idx_tables_type ON tables(type);
    `
  }
];

const runAutoMigrations = async () => {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Checking for pending migrations...');
    
    for (const migration of migrations) {
      try {
        // Try to execute migration
        await client.query(migration.sql);
        console.log(`✅ Migration applied: ${migration.name} (${migration.id})`);
      } catch (err) {
        // Check if error is because migration already applied
        if (err.message.includes('already exists') || err.message.includes('column "type" does not exist')) {
          console.log(`⏭️  Migration already applied: ${migration.name} (${migration.id})`);
        } else {
          console.error(`❌ Migration failed: ${migration.name}`, err.message);
          throw err;
        }
      }
    }
    
    console.log('✅ All migrations completed successfully');
  } catch (err) {
    console.error('❌ Auto-migration failed:', err.message);
    throw err;
  } finally {
    client.release();
  }
};

module.exports = { runAutoMigrations };
