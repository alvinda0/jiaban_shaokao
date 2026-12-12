-- Add operating hours columns to stores table
-- Stores jam operasional: opening_time (HH:MM) dan closing_time (HH:MM)

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='stores' AND column_name='opening_time') THEN
    ALTER TABLE stores ADD COLUMN opening_time VARCHAR(5) DEFAULT '09:00';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='stores' AND column_name='closing_time') THEN
    ALTER TABLE stores ADD COLUMN closing_time VARCHAR(5) DEFAULT '21:00';
  END IF;
END $$;
