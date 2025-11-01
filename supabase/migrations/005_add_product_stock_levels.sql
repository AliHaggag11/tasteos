-- Migration to support stock levels for both ingredients and completed products (menu items)

-- First, make ingredient_id nullable and add menu_item_id
ALTER TABLE stock_levels 
  DROP CONSTRAINT IF EXISTS stock_levels_ingredient_id_fkey,
  DROP CONSTRAINT IF EXISTS stock_levels_branch_id_ingredient_id_key;

-- Add menu_item_id column
ALTER TABLE stock_levels 
  ADD COLUMN IF NOT EXISTS menu_item_id UUID REFERENCES menu_items(id) ON DELETE CASCADE;

-- Make ingredient_id nullable
ALTER TABLE stock_levels 
  ALTER COLUMN ingredient_id DROP NOT NULL;

-- Add check constraint to ensure either ingredient_id or menu_item_id is set
ALTER TABLE stock_levels
  ADD CONSTRAINT stock_levels_require_item CHECK (
    (ingredient_id IS NOT NULL AND menu_item_id IS NULL) OR
    (ingredient_id IS NULL AND menu_item_id IS NOT NULL)
  );

-- Create unique indexes with WHERE clause for partial uniqueness
CREATE UNIQUE INDEX IF NOT EXISTS stock_levels_branch_ingredient_unique 
  ON stock_levels (branch_id, ingredient_id) 
  WHERE ingredient_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS stock_levels_branch_menu_item_unique 
  ON stock_levels (branch_id, menu_item_id) 
  WHERE menu_item_id IS NOT NULL;

-- Re-add foreign key constraint
ALTER TABLE stock_levels
  ADD CONSTRAINT stock_levels_ingredient_id_fkey 
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE;

-- Update stock_alerts to also support menu items (optional, for future use)
ALTER TABLE stock_alerts
  ADD COLUMN IF NOT EXISTS menu_item_id UUID REFERENCES menu_items(id) ON DELETE CASCADE;

-- Add check constraint for alerts
ALTER TABLE stock_alerts
  ADD CONSTRAINT stock_alerts_require_item CHECK (
    (ingredient_id IS NOT NULL AND menu_item_id IS NULL) OR
    (ingredient_id IS NULL AND menu_item_id IS NOT NULL)
  );

