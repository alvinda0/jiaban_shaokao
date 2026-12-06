-- Move logo from stores to companies table

-- 1. Add logo_url column to companies if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='companies' AND column_name='logo_url') THEN
    ALTER TABLE companies ADD COLUMN logo_url TEXT NULL;
  END IF;
END $$;

-- 2. Update companies table - copy logo_url from stores
-- For each company, get the logo from first store (or use company's own if already has one)
UPDATE companies c
SET logo_url = COALESCE(c.logo_url, s.logo_url)
FROM (
  SELECT DISTINCT ON (company_id) company_id, logo_url
  FROM stores
  WHERE company_id IS NOT NULL AND logo_url IS NOT NULL
  ORDER BY company_id, created_at ASC
) s
WHERE c.id = s.company_id AND c.logo_url IS NULL;

-- 3. Drop logo_url from stores (optional - comment out if you want to keep for backward compat)
-- ALTER TABLE stores DROP COLUMN IF EXISTS logo_url;

-- 4. Add index for logo_url in companies
CREATE INDEX IF NOT EXISTS idx_companies_logo_url ON companies(logo_url) WHERE logo_url IS NOT NULL;
