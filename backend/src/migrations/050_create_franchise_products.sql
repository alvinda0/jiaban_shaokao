-- Drop existing franchise_products table if it exists with wrong schema
DROP TABLE IF EXISTS franchise_products CASCADE;

-- Create Franchise Products table with correct UUID type for store_id
CREATE TABLE franchise_products (
  id BIGSERIAL PRIMARY KEY,
  product_name VARCHAR(255) NOT NULL,
  price DECIMAL(12,2) NOT NULL,
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_franchise_products_store_id ON franchise_products(store_id);
CREATE INDEX idx_franchise_products_created_at ON franchise_products(created_at);
