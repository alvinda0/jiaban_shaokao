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
