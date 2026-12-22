-- Add pb1_percentage column to franchise_orders table
ALTER TABLE franchise_orders
ADD COLUMN pb1_percentage DECIMAL(5, 2) DEFAULT 10.00;

-- Create index on pb1_percentage
CREATE INDEX idx_franchise_orders_pb1_percentage ON franchise_orders(pb1_percentage);
