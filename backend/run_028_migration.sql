-- Add scope type to vouchers
DO $$ BEGIN
  CREATE TYPE voucher_scope_type AS ENUM ('general', 'category', 'item');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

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

-- Insert into migrations_history
INSERT INTO migrations_history (name, status) 
VALUES ('028_add_voucher_scopes.sql', 'completed')
ON CONFLICT (name) DO NOTHING;
