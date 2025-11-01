-- ============================================
-- COMPREHENSIVE MOCK DATA FOR ALL COMPLETED PHASES
-- ============================================
-- This migration adds realistic test data for all completed features
-- Organization: Blimey (4de8f530-185f-4e57-a576-21a7978ad72c)

-- Add two branches
INSERT INTO branches (id, organization_id, name, address, phone, email, is_active)
VALUES
    ('00000000-0000-0000-0000-000000000010', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Downtown Branch', '123 Tahrir Square, Cairo', '+20 2 12345678', 'downtown@blimey.com', true),
    ('00000000-0000-0000-0000-000000000011', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Zamalek Branch', '456 Hassan Sabry St, Zamalek, Cairo', '+20 2 87654321', 'zamalek@blimey.com', true);

-- ============================================
-- MENU SYSTEM (Phase 2)
-- ============================================

-- Add categories
INSERT INTO categories (id, organization_id, name_en, name_ar, description, display_order, is_active)
VALUES
    ('00000000-0000-0000-0000-000000000020', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Appetizers', 'المقبلات', 'Start your meal with our delicious appetizers', 1, true),
    ('00000000-0000-0000-0000-000000000021', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Mains', 'الوجبات الرئيسية', 'Hearty main courses', 2, true),
    ('00000000-0000-0000-0000-000000000022', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Desserts', 'الحلويات', 'Sweet endings to your meal', 3, true),
    ('00000000-0000-0000-0000-000000000023', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Beverages', 'المشروبات', 'Hot and cold drinks', 4, true);

-- Add menu items
INSERT INTO menu_items (id, organization_id, category_id, name_en, name_ar, description_en, description_ar, price, cost_price, is_available, is_vegetarian, is_vegan, is_gluten_free, calories, prep_time)
VALUES
    -- Appetizers
    ('00000000-0000-0000-0000-000000000100', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000020', 'Caesar Salad', 'سلطة قيصر', 'Fresh romaine lettuce with Caesar dressing, croutons, and parmesan', 'خس روماني طازج مع صوص القيصر والخبز المحمص والبارميزان', 45.00, 18.00, true, true, false, false, 250, 10),
    ('00000000-0000-0000-0000-000000000101', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000020', 'Fried Calamari', 'كلاماري مقلي', 'Crispy golden calamari rings with spicy aioli', 'حلقات الكلاماري المقرمشة مع صلصة الآيولي الحارة', 65.00, 28.00, true, false, false, false, 320, 15),
    ('00000000-0000-0000-0000-000000000102', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000020', 'Hummus & Pita', 'حمص وخبز', 'Creamy hummus served with warm pita bread', 'حمص كريمي مع خبز بيتا دافئ', 35.00, 10.00, true, true, true, true, 180, 5),
    
    -- Mains
    ('00000000-0000-0000-0000-000000000103', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000021', 'Grilled Chicken Breast', 'صدور دجاج مشوية', 'Marinated chicken breast with roasted vegetables and mashed potatoes', 'صدور دجاج متبلة مع خضار مشوي و بطاطس مهروسة', 125.00, 45.00, true, false, false, true, 450, 25),
    ('00000000-0000-0000-0000-000000000104', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000021', 'Beef Burger', 'برجر لحوم', 'Angus beef patty, lettuce, tomato, cheese, special sauce, on brioche bun', 'كبدة لحم أنجوس مع خس وطماطم وجبن و صلصة خاصة في خبز البريوش', 95.00, 35.00, true, false, false, false, 680, 20),
    ('00000000-0000-0000-0000-000000000105', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000021', 'Seafood Pasta', 'باستا بحريات', 'Fresh pasta with shrimp, calamari, and mussels in marinara sauce', 'باستا طازجة مع جمبري وكلاماري وبلح البحر في صلصة مارينارا', 110.00, 40.00, true, false, false, false, 520, 22),
    ('00000000-0000-0000-0000-000000000106', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000021', 'Vegetarian Risotto', 'ريسوتو نباتي', 'Creamy arborio rice with mushrooms, asparagus, and truffle oil', 'أرز أربوريو كريمي مع فطر وأسبارجس وزيت الكمأة', 85.00, 30.00, true, true, false, false, 380, 25),
    
    -- Desserts
    ('00000000-0000-0000-0000-000000000107', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000022', 'Chocolate Lava Cake', 'كيك الشوكولاته المذابة', 'Warm chocolate cake with molten center, served with vanilla ice cream', 'كيك شوكولاتة دافئ مع قلب سائل يقدم مع آيس كريم فانيليا', 55.00, 15.00, true, true, false, false, 420, 15),
    ('00000000-0000-0000-0000-000000000108', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000022', 'Tiramisu', 'تيراميسو', 'Classic Italian dessert with espresso-soaked ladyfingers', 'حلوى إيطالية كلاسيكية مع بسكويت مشبع بالإسبريسو', 50.00, 12.00, true, false, false, false, 340, 10),
    ('00000000-0000-0000-0000-000000000109', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000022', 'Fresh Fruit Bowl', 'طبق فواكه طازجة', 'Seasonal fresh fruits with honey drizzle', 'فواكه طازجة موسمية مع عسل', 40.00, 12.00, true, true, true, true, 150, 5),
    
    -- Beverages
    ('00000000-0000-0000-0000-000000000110', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000023', 'Fresh Orange Juice', 'عصير برتقال طازج', 'Freshly squeezed orange juice', 'عصير برتقال طبيعي', 25.00, 8.00, true, true, true, true, 120, 3),
    ('00000000-0000-0000-0000-000000000111', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000023', 'Cappuccino', 'كابتشينو', 'Italian espresso with steamed milk foam', 'إسبريسو إيطالي مع رغوة حليب ساخن', 35.00, 10.00, true, true, true, true, 80, 5),
    ('00000000-0000-0000-0000-000000000112', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000023', 'Sparkling Water', 'مياه غازية', 'Imported sparkling mineral water', 'مياه معدنية غازية مستوردة', 15.00, 5.00, true, true, true, true, 0, 1);

-- Add tables for dine-in (Phase 2)
INSERT INTO tables (id, branch_id, table_number, qr_code_url, qr_scan_count, last_scan_at)
VALUES
    ('00000000-0000-0000-0000-000000000200', '00000000-0000-0000-0000-000000000010', '1', '/qr/downtown-table-1', 15, NOW() - INTERVAL '2 hours'),
    ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000010', '2', '/qr/downtown-table-2', 8, NOW() - INTERVAL '1 day'),
    ('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000011', '1', '/qr/zamalek-table-1', 22, NOW() - INTERVAL '30 minutes'),
    ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000011', '5', '/qr/zamalek-table-5', 5, NOW() - INTERVAL '3 days');

-- ============================================
-- INVENTORY SYSTEM (Phase 7)
-- ============================================

-- Add ingredients
INSERT INTO ingredients (id, organization_id, name, unit, category, supplier, avg_cost_per_unit)
VALUES
    ('00000000-0000-0000-0000-000000000300', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Chicken Breast', 'kg', 'Proteins', 'Fresh Meat Co.', 85.00),
    ('00000000-0000-0000-0000-000000000301', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Beef Minced', 'kg', 'Proteins', 'Fresh Meat Co.', 120.00),
    ('00000000-0000-0000-0000-000000000302', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Calamari', 'kg', 'Seafood', 'Ocean Fresh Ltd.', 140.00),
    ('00000000-0000-0000-0000-000000000303', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Shrimp', 'kg', 'Seafood', 'Ocean Fresh Ltd.', 180.00),
    ('00000000-0000-0000-0000-000000000304', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Lettuce', 'kg', 'Vegetables', 'Green Valley Farms', 15.00),
    ('00000000-0000-0000-0000-000000000305', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Tomatoes', 'kg', 'Vegetables', 'Green Valley Farms', 12.00),
    ('00000000-0000-0000-0000-000000000306', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Olive Oil', 'liter', 'Condiments', 'Mediterranean Imports', 85.00),
    ('00000000-0000-0000-0000-000000000307', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Flour', 'kg', 'Baking', 'Golden Grain Mills', 25.00),
    ('00000000-0000-0000-0000-000000000308', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Rice', 'kg', 'Grains', 'Golden Grain Mills', 20.00),
    ('00000000-0000-0000-0000-000000000309', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Milk', 'liter', 'Dairy', 'Farm Fresh Dairy', 12.00),
    ('00000000-0000-0000-0000-000000000310', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Cheese', 'kg', 'Dairy', 'Farm Fresh Dairy', 60.00),
    ('00000000-0000-0000-0000-000000000311', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Bread Bun', 'piece', 'Bakery', 'Daily Bread Bakery', 2.50),
    ('00000000-0000-0000-0000-000000000312', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Chocolate', 'kg', 'Sweets', 'Sweet Imports LLC', 150.00);

-- Add recipes (item_ingredients) - mapping menu items to ingredients
INSERT INTO item_ingredients (id, menu_item_id, ingredient_id, quantity)
VALUES
    -- Caesar Salad (Menu Item 100)
    ('00000000-0000-0000-0000-000000000400', '00000000-0000-0000-0000-000000000100', '00000000-0000-0000-0000-000000000304', 0.2), -- 200g lettuce
    ('00000000-0000-0000-0000-000000000401', '00000000-0000-0000-0000-000000000100', '00000000-0000-0000-0000-000000000306', 0.05), -- 50ml olive oil
    ('00000000-0000-0000-0000-000000000402', '00000000-0000-0000-0000-000000000100', '00000000-0000-0000-0000-000000000311', 0.5), -- 0.5 piece bread for croutons
    
    -- Fried Calamari (Menu Item 101)
    ('00000000-0000-0000-0000-000000000403', '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000302', 0.3), -- 300g calamari
    ('00000000-0000-0000-0000-000000000404', '00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000307', 0.1), -- 100g flour
    
    -- Beef Burger (Menu Item 104)
    ('00000000-0000-0000-0000-000000000405', '00000000-0000-0000-0000-000000000104', '00000000-0000-0000-0000-000000000301', 0.2), -- 200g beef
    ('00000000-0000-0000-0000-000000000406', '00000000-0000-0000-0000-000000000104', '00000000-0000-0000-0000-000000000304', 0.05), -- 50g lettuce
    ('00000000-0000-0000-0000-000000000407', '00000000-0000-0000-0000-000000000104', '00000000-0000-0000-0000-000000000305', 0.05), -- 50g tomatoes
    ('00000000-0000-0000-0000-000000000408', '00000000-0000-0000-0000-000000000104', '00000000-0000-0000-0000-000000000310', 0.03), -- 30g cheese
    ('00000000-0000-0000-0000-000000000409', '00000000-0000-0000-0000-000000000104', '00000000-0000-0000-0000-000000000311', 1), -- 1 bun
    
    -- Grilled Chicken Breast (Menu Item 103)
    ('00000000-0000-0000-0000-000000000410', '00000000-0000-0000-0000-000000000103', '00000000-0000-0000-0000-000000000300', 0.25), -- 250g chicken
    ('00000000-0000-0000-0000-000000000411', '00000000-0000-0000-0000-000000000103', '00000000-0000-0000-0000-000000000306', 0.02), -- 20ml olive oil
    
    -- Seafood Pasta (Menu Item 105)
    ('00000000-0000-0000-0000-000000000412', '00000000-0000-0000-0000-000000000105', '00000000-0000-0000-0000-000000000303', 0.15), -- 150g shrimp
    ('00000000-0000-0000-0000-000000000413', '00000000-0000-0000-0000-000000000105', '00000000-0000-0000-0000-000000000302', 0.10), -- 100g calamari
    ('00000000-0000-0000-0000-000000000414', '00000000-0000-0000-0000-000000000105', '00000000-0000-0000-0000-000000000308', 0.15), -- 150g pasta
    
    -- Chocolate Lava Cake (Menu Item 107)
    ('00000000-0000-0000-0000-000000000415', '00000000-0000-0000-0000-000000000107', '00000000-0000-0000-0000-000000000312', 0.05), -- 50g chocolate
    ('00000000-0000-0000-0000-000000000416', '00000000-0000-0000-0000-000000000107', '00000000-0000-0000-0000-000000000307', 0.03), -- 30g flour
    ('00000000-0000-0000-0000-000000000417', '00000000-0000-0000-0000-000000000107', '00000000-0000-0000-0000-000000000309', 0.05); -- 50ml milk

-- Add stock levels
INSERT INTO stock_levels (id, branch_id, ingredient_id, current_quantity, par_level, reorder_point, last_updated)
VALUES
    -- Downtown Branch Stock
    ('00000000-0000-0000-0000-000000000500', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000300', 15.5, 20, 8, NOW()), -- Chicken - Good
    ('00000000-0000-0000-0000-000000000501', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000301', 4.2, 15, 5, NOW()), -- Beef - Low
    ('00000000-0000-0000-0000-000000000502', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000302', 3.1, 10, 4, NOW()), -- Calamari - Low
    ('00000000-0000-0000-0000-000000000503', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000303', 7.8, 12, 5, NOW()), -- Shrimp - OK
    ('00000000-0000-0000-0000-000000000504', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000304', 25.0, 30, 10, NOW()), -- Lettuce - Good
    ('00000000-0000-0000-0000-000000000505', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000307', 45.0, 50, 20, NOW()), -- Flour - Good
    ('00000000-0000-0000-0000-000000000506', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000312', 2.5, 10, 3, NOW()), -- Chocolate - Low
    ('00000000-0000-0000-0000-000000000507', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000311', 50, 100, 30, NOW()), -- Buns - OK
    
    -- Zamalek Branch Stock
    ('00000000-0000-0000-0000-000000000510', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000300', 8.2, 20, 8, NOW()), -- Chicken - Good
    ('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000301', 2.5, 15, 5, NOW()), -- Beef - Critical
    ('00000000-0000-0000-0000-000000000512', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000302', 6.0, 10, 4, NOW()), -- Calamari - OK
    ('00000000-0000-0000-0000-000000000513', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000304', 12.5, 30, 10, NOW()), -- Lettuce - Good
    ('00000000-0000-0000-0000-000000000514', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000311', 35, 100, 30, NOW()); -- Buns - OK

-- Add stock alerts
INSERT INTO stock_alerts (id, branch_id, ingredient_id, alert_type, message, is_resolved, created_at)
VALUES
    ('00000000-0000-0000-0000-000000000600', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000301', 'low_stock', 'Stock level is below reorder point (4.2 kg remaining)', false, NOW() - INTERVAL '2 hours'),
    ('00000000-0000-0000-0000-000000000601', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000302', 'low_stock', 'Stock level is below reorder point (3.1 kg remaining)', false, NOW() - INTERVAL '1 day'),
    ('00000000-0000-0000-0000-000000000602', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000312', 'low_stock', 'Stock level is below reorder point (2.5 kg remaining)', false, NOW() - INTERVAL '3 hours'),
    ('00000000-0000-0000-0000-000000000603', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000301', 'low_stock', 'Stock level is below reorder point (2.5 kg remaining)', false, NOW() - INTERVAL '30 minutes');

-- Add purchase orders
INSERT INTO purchase_orders (id, organization_id, branch_id, po_number, status, total_amount, supplier, notes, expected_delivery_date)
VALUES
    ('00000000-0000-0000-0000-000000000700', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000010', 'PO-20250124-001', 'sent', 2450.00, 'Fresh Meat Co.', 'Urgent delivery needed', NOW() + INTERVAL '2 days'),
    ('00000000-0000-0000-0000-000000000701', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000010', 'PO-20250124-002', 'draft', 1500.00, 'Ocean Fresh Ltd.', NULL, NULL);

-- Add purchase order items
INSERT INTO purchase_order_items (id, purchase_order_id, ingredient_id, quantity, unit_price, total_price, received_quantity)
VALUES
    -- PO 700
    ('00000000-0000-0000-0000-000000000800', '00000000-0000-0000-0000-000000000700', '00000000-0000-0000-0000-000000000301', 15.0, 120.00, 1800.00, 0),
    ('00000000-0000-0000-0000-000000000801', '00000000-0000-0000-0000-000000000700', '00000000-0000-0000-0000-000000000300', 5.0, 85.00, 425.00, 0),
    ('00000000-0000-0000-0000-000000000802', '00000000-0000-0000-0000-000000000700', '00000000-0000-0000-0000-000000000310', 3.75, 60.00, 225.00, 0),
    
    -- PO 701
    ('00000000-0000-0000-0000-000000000803', '00000000-0000-0000-0000-000000000701', '00000000-0000-0000-0000-000000000302', 8.0, 140.00, 1120.00, 0),
    ('00000000-0000-0000-0000-000000000804', '00000000-0000-0000-0000-000000000701', '00000000-0000-0000-0000-000000000303', 5.0, 76.00, 380.00, 0);

-- ============================================
-- CUSTOMERS & LOYALTY (Phase 6)
-- ============================================

-- Add customers
INSERT INTO customers (id, organization_id, email, phone, name, total_orders, total_spent, last_order_at, created_at)
VALUES
    ('00000000-0000-0000-0000-000000000900', '4de8f530-185f-4e57-a576-21a7978ad72c', 'ahmed.mohamed@email.com', '+20 100 123 4567', 'Ahmed Mohamed', 8, 1120.00, NOW() - INTERVAL '2 days', NOW() - INTERVAL '45 days'),
    ('00000000-0000-0000-0000-000000000901', '4de8f530-185f-4e57-a576-21a7978ad72c', NULL, '+20 111 234 5678', 'Sarah Hassan', 15, 1895.00, NOW() - INTERVAL '5 hours', NOW() - INTERVAL '120 days'),
    ('00000000-0000-0000-0000-000000000902', '4de8f530-185f-4e57-a576-21a7978ad72c', 'mohamed.ali@email.com', '+20 122 345 6789', 'Mohamed Ali', 3, 285.00, NOW() - INTERVAL '10 days', NOW() - INTERVAL '30 days'),
    ('00000000-0000-0000-0000-000000000903', '4de8f530-185f-4e57-a576-21a7978ad72c', 'fatima.ibrahim@email.com', '+20 133 456 7890', 'Fatima Ibrahim', 22, 3240.00, NOW() - INTERVAL '1 day', NOW() - INTERVAL '180 days'),
    ('00000000-0000-0000-0000-000000000904', '4de8f530-185f-4e57-a576-21a7978ad72c', NULL, '+20 144 567 8901', 'Youssef Khalil', 5, 475.00, NOW() - INTERVAL '7 days', NOW() - INTERVAL '60 days');

-- Add loyalty rules
INSERT INTO loyalty_rules (id, organization_id, name, points_per_dollar, visit_threshold, visit_reward, tier_thresholds, point_expiry_days, is_active)
VALUES
    ('00000000-0000-0000-0000-000000000950', '4de8f530-185f-4e57-a576-21a7978ad72c', 'Standard Rewards', 10, NULL, NULL, '{"Bronze": 0, "Silver": 500, "Gold": 1500, "Platinum": 3000}'::jsonb, 365, true);

-- Add loyalty cards
INSERT INTO loyalty_cards (id, organization_id, customer_id, points_balance, tier, is_active)
VALUES
    ('00000000-0000-0000-0000-000000000951', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000900', 450, 'Bronze', true),
    ('00000000-0000-0000-0000-000000000952', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000901', 825, 'Silver', true),
    ('00000000-0000-0000-0000-000000000953', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000902', 142, 'Bronze', true),
    ('00000000-0000-0000-0000-000000000954', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000903', 1620, 'Gold', true),
    ('00000000-0000-0000-0000-000000000955', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000904', 237, 'Bronze', true);

-- Add loyalty transactions
INSERT INTO loyalty_transactions (id, loyalty_card_id, points_change, balance_after, transaction_type, description, order_id, created_at)
VALUES
    ('00000000-0000-0000-0000-000000000960', '00000000-0000-0000-0000-000000000951', 125, 450, 'earned', 'Points earned for order ORD-20250120-001', NULL, NOW() - INTERVAL '2 days'),
    ('00000000-0000-0000-0000-000000000961', '00000000-0000-0000-0000-000000000952', 95, 825, 'earned', 'Points earned for order ORD-20250123-005', NULL, NOW() - INTERVAL '5 hours'),
    ('00000000-0000-0000-0000-000000000962', '00000000-0000-0000-0000-000000000954', 110, 1620, 'earned', 'Points earned for order ORD-20250122-012', NULL, NOW() - INTERVAL '1 day');

-- ============================================
-- ORDERS & PAYMENTS (Phase 3)
-- ============================================

-- Add some recent orders
INSERT INTO orders (id, organization_id, branch_id, customer_id, table_id, order_number, status, order_type, subtotal, tax, discount, total, currency, customer_phone, customer_email, customer_name, created_at)
VALUES
    ('00000000-0000-0000-0000-000000001000', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000901', NULL, 'ORD-20250124-001', 'completed', 'delivery', 140.00, 19.60, 0, 159.60, 'EGP', '+20 111 234 5678', NULL, 'Sarah Hassan', NOW() - INTERVAL '5 hours'),
    ('00000000-0000-0000-0000-000000001001', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000903', '00000000-0000-0000-0000-000000000202', 'ORD-20250124-002', 'ready', 'dine-in', 125.00, 17.50, 0, 142.50, 'EGP', NULL, 'fatima.ibrahim@email.com', 'Fatima Ibrahim', NOW() - INTERVAL '30 minutes'),
    ('00000000-0000-0000-0000-000000001002', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000010', NULL, NULL, 'ORD-20250124-003', 'preparing', 'takeaway', 95.00, 13.30, 0, 108.30, 'EGP', '+20 155 678 9012', NULL, 'Guest Customer', NOW() - INTERVAL '15 minutes');

-- Add order items
INSERT INTO order_items (id, order_id, menu_item_id, item_name, quantity, price, total_price, modifiers)
VALUES
    -- Order 1000
    ('00000000-0000-0000-0000-000000001100', '00000000-0000-0000-0000-000000001000', '00000000-0000-0000-0000-000000000104', 'Beef Burger', 1, 95.00, 95.00, NULL),
    ('00000000-0000-0000-0000-000000001101', '00000000-0000-0000-0000-000000001000', '00000000-0000-0000-0000-000000000110', 'Fresh Orange Juice', 2, 25.00, 50.00, NULL),
    ('00000000-0000-0000-0000-000000001102', '00000000-0000-0000-0000-000000001000', '00000000-0000-0000-0000-000000000107', 'Chocolate Lava Cake', 1, 55.00, 55.00, NULL),
    
    -- Order 1001
    ('00000000-0000-0000-0000-000000001103', '00000000-0000-0000-0000-000000001001', '00000000-0000-0000-0000-000000000103', 'Grilled Chicken Breast', 1, 125.00, 125.00, NULL),
    
    -- Order 1002
    ('00000000-0000-0000-0000-000000001104', '00000000-0000-0000-0000-000000001002', '00000000-0000-0000-0000-000000000104', 'Beef Burger', 1, 95.00, 95.00, NULL);

-- Add payment for completed order
INSERT INTO payments (id, organization_id, order_id, amount, currency, payment_method, status, paymob_transaction_id)
VALUES
    ('00000000-0000-0000-0000-000000001200', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000001000', 159.60, 'EGP', 'card', 'success', 'PAYMOB-TXN-12345678');

-- ============================================
-- ANALYTICS (Phase 4)
-- ============================================

-- Add menu analytics data for past 30 days
INSERT INTO menu_analytics (id, organization_id, menu_item_id, date, views, add_to_carts, orders, revenue)
VALUES
    -- Today's data
    ('00000000-0000-0000-0000-000000001300', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000100', CURRENT_DATE, 45, 12, 8, 360.00),
    ('00000000-0000-0000-0000-000000001301', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000104', CURRENT_DATE, 120, 35, 25, 2375.00),
    ('00000000-0000-0000-0000-000000001302', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000103', CURRENT_DATE, 88, 18, 15, 1875.00),
    ('00000000-0000-0000-0000-000000001303', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000107', CURRENT_DATE, 65, 22, 18, 990.00),
    
    -- Yesterday
    ('00000000-0000-0000-0000-000000001310', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000100', CURRENT_DATE - 1, 52, 15, 12, 540.00),
    ('00000000-0000-0000-0000-000000001311', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000104', CURRENT_DATE - 1, 135, 42, 38, 3610.00),
    ('00000000-0000-0000-0000-000000001312', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000103', CURRENT_DATE - 1, 92, 20, 17, 2125.00),
    ('00000000-0000-0000-0000-000000001313', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000107', CURRENT_DATE - 1, 58, 19, 15, 825.00),
    
    -- 2 days ago
    ('00000000-0000-0000-0000-000000001320', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000104', CURRENT_DATE - 2, 140, 40, 35, 3325.00),
    ('00000000-0000-0000-0000-000000001321', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000107', CURRENT_DATE - 2, 70, 25, 20, 1100.00),
    
    -- Week ago
    ('00000000-0000-0000-0000-000000001330', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000104', CURRENT_DATE - 7, 128, 38, 32, 3040.00),
    ('00000000-0000-0000-0000-000000001331', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000103', CURRENT_DATE - 7, 105, 28, 22, 2750.00);

-- Add AI insights
INSERT INTO ai_insights (id, organization_id, insight_type, title, summary, data)
VALUES
    ('00000000-0000-0000-0000-000000001400', '4de8f530-185f-4e57-a576-21a7978ad72c', 'performance', 'Best Selling Item', 'Beef Burger is your top performer with 98 orders this week, generating 9,310 EGP revenue', '{"recommendations": [{"action": "Consider promoting this item during peak hours", "impact": "high"}]}'::jsonb),
    ('00000000-0000-0000-0000-000000001401', '4de8f530-185f-4e57-a576-21a7978ad72c', 'performance', 'Underperforming Item', 'Hummus & Pita has low order conversion (65 views, 8 orders = 12.3% rate)', '{"recommendations": [{"action": "Review pricing or reposition this item", "impact": "medium"}]}'::jsonb);

-- ============================================
-- FEEDBACK SYSTEM (Phase 10 - partial)
-- ============================================

-- Add feedback categories (global categories)
INSERT INTO feedback_categories (id, name, icon)
VALUES
    ('00000000-0000-0000-0000-000000001500', 'Food Quality', '🍽️'),
    ('00000000-0000-0000-0000-000000001501', 'Service', '👨‍🍳'),
    ('00000000-0000-0000-0000-000000001502', 'Ambience', '🎨');

-- Add some feedback
INSERT INTO feedback (id, organization_id, customer_id, order_id, rating, comment, visibility, category_tags, created_at)
VALUES
    ('00000000-0000-0000-0000-000000001510', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000001000', 5, 'Excellent food and fast delivery! The burger was perfect.', 'public', '["Food Quality"]'::jsonb, NOW() - INTERVAL '4 hours'),
    ('00000000-0000-0000-0000-000000001511', '4de8f530-185f-4e57-a576-21a7978ad72c', '00000000-0000-0000-0000-000000000903', NULL, 4, 'Great atmosphere at the restaurant, very cozy place. Staff was friendly.', 'public', '["Service", "Ambience"]'::jsonb, NOW() - INTERVAL '1 day');

