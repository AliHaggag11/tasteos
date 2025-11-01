-- ============================================
-- BRANCH MENU AVAILABILITY OVERRIDES
-- ============================================
-- Allows branches to override menu item availability per location
-- If no override exists, uses the global menu_item.is_available value

CREATE TABLE branch_item_availability (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    is_available BOOLEAN NOT NULL DEFAULT true,
    price_override DECIMAL(10,2), -- Optional price override for this branch
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(branch_id, menu_item_id)
);

-- Indexes
CREATE INDEX idx_branch_item_availability_branch ON branch_item_availability(branch_id);
CREATE INDEX idx_branch_item_availability_item ON branch_item_availability(menu_item_id);

-- RLS Policies
ALTER TABLE branch_item_availability ENABLE ROW LEVEL SECURITY;

-- Allow organization members to view branch item availability
CREATE POLICY "Organization members can view branch item availability"
    ON branch_item_availability
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM organization_members om
            JOIN branches b ON b.organization_id = om.organization_id
            WHERE b.id = branch_item_availability.branch_id
            AND om.user_id = auth.uid()
        )
    );

-- Allow managers and owners to manage branch item availability
CREATE POLICY "Managers and owners can manage branch item availability"
    ON branch_item_availability
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM organization_members om
            JOIN branches b ON b.organization_id = om.organization_id
            WHERE b.id = branch_item_availability.branch_id
            AND om.user_id = auth.uid()
            AND om.role IN ('owner', 'manager')
        )
    );

