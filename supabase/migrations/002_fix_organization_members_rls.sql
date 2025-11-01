-- Fix RLS policy for organization_members to allow users to view their own membership
-- This fixes the circular dependency issue where users need to be members to view memberships

DROP POLICY IF EXISTS "Users can view members of their organizations" ON organization_members;

-- Allow users to view their own membership directly
CREATE POLICY "Users can view their own membership" ON organization_members
    FOR SELECT USING (user_id = auth.uid());

-- Allow users to view members of organizations they belong to
CREATE POLICY "Users can view members of their organizations" ON organization_members
    FOR SELECT USING (
        organization_id IN (
            SELECT organization_id 
            FROM organization_members 
            WHERE user_id = auth.uid()
        )
    );

