-- Migration: Convert table_type ENUM to VARCHAR for custom type support
-- This allows unlimited custom table types instead of just 4 preset types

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
-- Note: If other tables use this ENUM, they must be migrated first
DROP TYPE IF EXISTS table_type;

-- Step 7: Add index on type column for better query performance
CREATE INDEX IF NOT EXISTS idx_tables_type ON tables(type);
