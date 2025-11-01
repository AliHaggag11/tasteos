# Mock Data Setup Guide

## Overview
Comprehensive mock data has been created for **Blimey** restaurant to test all completed phases.

## Test Organization
- **Name:** Blimey
- **Subdomain:** blimey
- **Organization ID:** 4de8f530-185f-4e57-a576-21a7978ad72c
- **Currency:** EGP
- **Timezone:** Africa/Cairo

## Available Data by Phase

### Phase 1: Foundation & Authentication ✅
- **Organization:** Blimey (blimey)
- **Branches:** 2 locations
  - Downtown Branch
  - Zamalek Branch

### Phase 2: Smart QR Menus ✅
- **Categories:** 4 categories (Appetizers, Mains, Desserts, Beverages)
- **Menu Items:** 13 items with full Arabic translations
- **Tables:** 4 tables with QR codes across both branches
- **Examples:**
  - Caesar Salad (45 EGP)
  - Grilled Chicken Breast (125 EGP)
  - Beef Burger (95 EGP)
  - Chocolate Lava Cake (55 EGP)

### Phase 7: Auto-Inventory Tracking ✅
- **Ingredients:** 13 ingredients (proteins, vegetables, dairy, baking items)
- **Recipes:** 17 recipe mappings connecting menu items to ingredients
- **Stock Levels:** 15 stock entries across 2 branches
- **Stock Alerts:** 4 low stock alerts
- **Purchase Orders:** 2 purchase orders (1 sent, 1 draft)
- **Examples:**
  - Chicken Breast (15.5 kg at Downtown, 8.2 kg at Zamalek)
  - Beef (4.2 kg - LOW STOCK)
  - Chocolate (2.5 kg - CRITICAL)

### Phase 6: Loyalty & Membership ✅
- **Customers:** 5 customers with profiles
- **Loyalty Cards:** 5 loyalty cards with varying point balances
- **Loyalty Rules:** 1 active rule (10 points per dollar)
- **Transactions:** 3 loyalty transactions
- **Examples:**
  - Ahmed Mohamed: 450 points (Bronze)
  - Sarah Hassan: 825 points (Silver)
  - Fatima Ibrahim: 1620 points (Gold)

### Phase 3: Orders & Payments ✅
- **Orders:** 3 recent orders with different statuses
- **Order Items:** 5 order line items
- **Payment:** 1 completed payment record
- **Examples:**
  - Order 1000: Completed delivery for Sarah Hassan
  - Order 1001: Ready for dine-in
  - Order 1002: Preparing takeaway

### Phase 4: AI Menu Insights ✅
- **Menu Analytics:** 12 data points across multiple days
- **AI Insights:** 2 generated insights
- **Metrics Tracked:**
  - Views, add-to-carts, orders, revenue
  - Weekly comparisons
- **Examples:**
  - Best Seller: Beef Burger (98 orders this week)
  - Underperforming: Hummus & Pita

### Phase 10: Feedback System (Partial) ✅
- **Feedback Categories:** 3 categories (Food, Service, Ambience)
- **Reviews:** 2 customer feedback entries
- **Examples:**
  - 5-star review from Sarah Hassan
  - 4-star review from Fatima Ibrahim

## Testing Features

### Inventory Dashboard
- View all ingredients with full details
- Check stock levels by branch
- See low stock alerts with warnings
- Generate purchase orders from recommendations
- View runout timeline predictions

### Menu Management
- Browse 13 menu items with dietary labels
- See 4 categories with Arabic translations
- View recipe mappings for dishes
- Check menu analytics and insights

### Orders Management
- Track 3 recent orders with different statuses
- View order details and items
- See payment status

### Loyalty Program
- Search 5 active members by phone/email
- View loyalty cards with points
- Check transaction history
- Generate Apple Wallet passes

### AI Insights
- View performance analytics
- See best-selling items
- Check underperforming items
- Get pricing suggestions

## How to Test

1. **Run the migration:**
   ```bash
   # In Supabase dashboard or using CLI
   supabase db push
   ```

2. **Access the dashboard:**
   - Navigate to your Bistro Bella subdomain
   - Login as the organization owner
   - Explore all tabs in the dashboard

3. **Test Inventory:**
   - Go to Inventory > Ingredients tab
   - Check Stock Levels tab for branch-wise data
   - View Alerts tab for low stock warnings
   - Explore Runout Timeline for predictions
   - Generate Purchase Orders from alerts

4. **Test Menu:**
   - Go to Menu Manager > Items
   - View recipe mappings in Menu Manager > Recipes
   - Check Categories management

5. **Test Orders:**
   - Go to Orders dashboard
   - View different order statuses
   - Update order statuses

6. **Test Loyalty:**
   - Go to Loyalty > Members
   - Search for customers
   - View loyalty cards
   - Check transaction history

7. **Test Analytics:**
   - Go to AI Insights
   - View performance metrics
   - Check best sellers and underperformers

## Sample Queries

### Get low stock items:
All items below reorder point are already flagged and visible in alerts.

### Test Recipe Mapping:
Beef Burger uses: 200g beef, 50g lettuce, 50g tomatoes, 30g cheese, 1 bun.

### Test Inventory Deduction:
When you complete an order, inventory automatically deducts based on recipes.

### Test Purchase Orders:
Generate PO from alerts or manually create one.

### Test Runout Predictions:
Predictions calculated based on last 30 days of consumption patterns.

## Notes
- All data is linked to organization ID: `00000000-0000-0000-0000-000000000001`
- Branch IDs: Downtown (000...010), Zamalek (000...011)
- All amounts in EGP
- Dates use NOW() with intervals for realistic timestamps
- Some ingredients have multiple recipes showing upselling opportunities

