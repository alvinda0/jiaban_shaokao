-- Add company_id to stores table
ALTER TABLE stores ADD COLUMN IF NOT EXISTS company_id UUID;

-- Add foreign key
ALTER TABLE stores ADD CONSTRAINT fk_stores_company_id 
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE;

-- Add index
CREATE INDEX IF NOT EXISTS idx_stores_company_id ON stores(company_id);

-- Add constraint to ensure every store belongs to a company
ALTER TABLE stores ADD CONSTRAINT stores_company_id_not_null 
  CHECK (company_id IS NOT NULL) NOT VALID;
