-- Add 'owner' role (hierarchical between superuser and admin)
INSERT INTO roles (name) VALUES ('owner')
ON CONFLICT (name) DO NOTHING;
