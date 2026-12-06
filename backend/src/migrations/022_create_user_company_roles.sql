-- Create user_company_roles table (many-to-many with role)
-- This allows a user to have different roles across different companies
CREATE TABLE IF NOT EXISTS user_company_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  company_id UUID NOT NULL,
  role_name VARCHAR(50) NOT NULL,
  
  -- Metadata
  assigned_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Foreign keys
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
  
  -- Unique constraint: one role per user per company
  UNIQUE(user_id, company_id)
);

-- Add indexes
CREATE INDEX idx_user_company_roles_user_id ON user_company_roles(user_id);
CREATE INDEX idx_user_company_roles_company_id ON user_company_roles(company_id);
CREATE INDEX idx_user_company_roles_role_name ON user_company_roles(role_name);

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION update_user_company_roles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_user_company_roles_updated_at ON user_company_roles;
CREATE TRIGGER trigger_user_company_roles_updated_at
  BEFORE UPDATE ON user_company_roles
  FOR EACH ROW
  EXECUTE FUNCTION update_user_company_roles_updated_at();
