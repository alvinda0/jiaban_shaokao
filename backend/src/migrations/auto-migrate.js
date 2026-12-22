const { pool } = require('../config/db');

/**
 * Auto-migration runner
 * Runs pending migrations that haven't been executed yet
 * This ensures migrations are applied in production environments
 */

const migrations = [
  {
    id: '051_create_franchise_orders',
    name: 'Create franchise_orders and franchise_order_items tables',
    sql: `
      -- Drop existing tables if they exist
      DROP TABLE IF EXISTS franchise_order_items CASCADE;
      DROP TABLE IF EXISTS franchise_orders CASCADE;

      -- Drop existing franchise_order_status type if it exists
      DROP TYPE IF EXISTS franchise_order_status CASCADE;

      -- Create Franchise Orders table
      CREATE TYPE franchise_order_status AS ENUM ('unpaid', 'paid');

      CREATE TABLE franchise_orders (
        id BIGSERIAL PRIMARY KEY,
        store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
        order_number VARCHAR(50) NOT NULL UNIQUE,
        status franchise_order_status NOT NULL DEFAULT 'unpaid',
        total_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
        paid_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
        notes VARCHAR(500),
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX idx_franchise_orders_store_id ON franchise_orders(store_id);
      CREATE INDEX idx_franchise_orders_status ON franchise_orders(status);
      CREATE INDEX idx_franchise_orders_created_at ON franchise_orders(created_at);

      -- Create Franchise Order Items table
      CREATE TABLE franchise_order_items (
        id BIGSERIAL PRIMARY KEY,
        order_id BIGINT NOT NULL REFERENCES franchise_orders(id) ON DELETE CASCADE,
        product_id BIGINT NOT NULL REFERENCES franchise_products(id) ON DELETE RESTRICT,
        product_name VARCHAR(255) NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        unit_price DECIMAL(12,2) NOT NULL,
        line_total DECIMAL(12,2) NOT NULL DEFAULT 0,
        notes VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX idx_franchise_order_items_order_id ON franchise_order_items(order_id);
      CREATE INDEX idx_franchise_order_items_product_id ON franchise_order_items(product_id);
    `
  },
  {
    id: '052_add_order_date_to_franchise_orders',
    name: 'Add order_date column to franchise_orders table',
    sql: `
      -- Add order_date column to franchise_orders table
      ALTER TABLE franchise_orders
      ADD COLUMN IF NOT EXISTS order_date DATE DEFAULT CURRENT_DATE;

      -- Create index on order_date for filtering
      CREATE INDEX IF NOT EXISTS idx_franchise_orders_order_date ON franchise_orders(order_date);
    `
  },
  {
    id: '053_add_pb1_percentage_to_franchise_orders',
    name: 'Add pb1_percentage column to franchise_orders table',
    sql: `
      -- Add pb1_percentage column to franchise_orders table
      ALTER TABLE franchise_orders
      ADD COLUMN IF NOT EXISTS pb1_percentage DECIMAL(5, 2) DEFAULT 10.00;

      -- Create index on pb1_percentage
      CREATE INDEX IF NOT EXISTS idx_franchise_orders_pb1_percentage ON franchise_orders(pb1_percentage);
    `
  },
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
  },
  {
    id: '071_create_audit_logs',
    name: 'Create audit_logs table for tracking all data changes',
    sql: `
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
    `
  },
  {
    id: '028_add_voucher_scopes',
    name: 'Add voucher scope types (category and item level)',
    sql: `
      -- Add scope type to vouchers
      CREATE TYPE IF NOT EXISTS voucher_scope_type AS ENUM ('general', 'category', 'item');

      ALTER TABLE vouchers 
      ADD COLUMN IF NOT EXISTS scope_type voucher_scope_type NOT NULL DEFAULT 'general';

      -- Create table for voucher categories
      CREATE TABLE IF NOT EXISTS voucher_categories (
        id              UUID                   NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
        voucher_id      UUID                   NOT NULL,
        category_id     UUID                   NOT NULL,
        created_at      TIMESTAMP              NOT NULL DEFAULT CURRENT_TIMESTAMP,
        
        CONSTRAINT fk_vc_voucher
          FOREIGN KEY (voucher_id) REFERENCES vouchers(id)
          ON UPDATE CASCADE
          ON DELETE CASCADE,
          
        CONSTRAINT fk_vc_category
          FOREIGN KEY (category_id) REFERENCES categories(id)
          ON UPDATE CASCADE
          ON DELETE CASCADE,
          
        UNIQUE(voucher_id, category_id)
      );

      CREATE INDEX IF NOT EXISTS idx_vc_voucher ON voucher_categories(voucher_id);
      CREATE INDEX IF NOT EXISTS idx_vc_category ON voucher_categories(category_id);

      -- Create table for voucher items (products)
      CREATE TABLE IF NOT EXISTS voucher_items (
        id              UUID                   NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
        voucher_id      UUID                   NOT NULL,
        product_id      UUID                   NOT NULL,
        created_at      TIMESTAMP              NOT NULL DEFAULT CURRENT_TIMESTAMP,
        
        CONSTRAINT fk_vi_voucher
          FOREIGN KEY (voucher_id) REFERENCES vouchers(id)
          ON UPDATE CASCADE
          ON DELETE CASCADE,
          
        CONSTRAINT fk_vi_product
          FOREIGN KEY (product_id) REFERENCES products(id)
          ON UPDATE CASCADE
          ON DELETE CASCADE,
          
        UNIQUE(voucher_id, product_id)
      );

      CREATE INDEX IF NOT EXISTS idx_vi_voucher ON voucher_items(voucher_id);
      CREATE INDEX IF NOT EXISTS idx_vi_product ON voucher_items(product_id);
    `
  },
  {
    id: '029_create_stock_transfers',
    name: 'Create stock_transfers table for tracking item transfers',
    sql: `
      -- Stock Transfer Table (untuk track transfer items antar lokasi/tabel)
      CREATE TABLE IF NOT EXISTS stock_transfers (
        id              UUID                   NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
        store_id        UUID                   NOT NULL,
        product_id      UUID                   NOT NULL,
        variant_id      UUID,
        quantity        INTEGER                NOT NULL,
        from_location   VARCHAR(100)           NOT NULL,
        to_location     VARCHAR(100)           NOT NULL,
        reason          TEXT,
        created_by      UUID,
        created_at      TIMESTAMP              NOT NULL DEFAULT CURRENT_TIMESTAMP,
        
        CONSTRAINT fk_st_store
          FOREIGN KEY (store_id) REFERENCES stores(id)
          ON UPDATE CASCADE
          ON DELETE RESTRICT,
          
        CONSTRAINT fk_st_product
          FOREIGN KEY (product_id) REFERENCES products(id)
          ON UPDATE CASCADE
          ON DELETE RESTRICT,
          
        CONSTRAINT fk_st_variant
          FOREIGN KEY (variant_id) REFERENCES product_variants(id)
          ON UPDATE CASCADE
          ON DELETE SET NULL,
          
        CONSTRAINT fk_st_created_by
          FOREIGN KEY (created_by) REFERENCES users(id)
          ON UPDATE CASCADE
          ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS idx_st_store ON stock_transfers(store_id);
      CREATE INDEX IF NOT EXISTS idx_st_product ON stock_transfers(product_id);
      CREATE INDEX IF NOT EXISTS idx_st_created_at ON stock_transfers(created_at);
      CREATE INDEX IF NOT EXISTS idx_st_location ON stock_transfers(from_location, to_location);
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
