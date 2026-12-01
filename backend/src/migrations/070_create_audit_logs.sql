-- Create audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT,
  username VARCHAR(255),
  user_role VARCHAR(50),
  action VARCHAR(10), -- POST, PUT, PATCH, DELETE
  resource_type VARCHAR(100), -- e.g., orders, products, users
  resource_id BIGINT,
  endpoint VARCHAR(500),
  ip_address VARCHAR(45), -- IPv4 or IPv6
  user_agent TEXT,
  device_type VARCHAR(50), -- Chrome, Postman, Safari, Mobile, etc
  old_data JSONB, -- Data sebelum perubahan
  new_data JSONB, -- Data setelah perubahan
  changes JSONB, -- Perubahan field-by-field
  status_code INTEGER,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Create indexes untuk query yang sering
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_ip_address ON audit_logs(ip_address);
