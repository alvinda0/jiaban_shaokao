-- Add order_date column to franchise_orders table
ALTER TABLE franchise_orders
ADD COLUMN order_date DATE DEFAULT CURRENT_DATE;

-- Create index on order_date for filtering
CREATE INDEX idx_franchise_orders_order_date ON franchise_orders(order_date);
