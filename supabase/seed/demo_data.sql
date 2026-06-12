-- ChemiPro India — demo seed data
-- Run AFTER initial_schema.sql in Supabase SQL Editor
--
-- Dates use current_date so upcoming dispatches / forecast stay relevant.
-- Re-run safe: removes previous seed rows (UUID prefix dec00000-*) then re-inserts.
--
-- profiles / alert_dismissals: not seeded (come from real signup + user actions)
-- created_by on orders/dispatches: NULL (no auth user required for seed)

begin;

-- ---------------------------------------------------------------------------
-- Reset previous seed (only our fixed demo UUIDs)
-- ---------------------------------------------------------------------------
delete from public.dispatches
where order_id::text like 'dec10000-%';

delete from public.orders
where id::text like 'dec10000-%';

delete from public.clients
where id::text like 'dec00000-%';

-- ---------------------------------------------------------------------------
-- clients (forecast + order clients)
-- ---------------------------------------------------------------------------
insert into public.clients (
  id, name, product_name, avg_quantity, avg_price, avg_interval_days,
  last_order_date, predicted_reorder_date, total_orders
) values
  -- clients with orders in dashboard
  ('dec00000-0001-4000-8000-000000000001', 'UPL',                 'Sodium Hydroxide',    85,  52, 52, current_date - 45, current_date + 4,  12),
  ('dec00000-0001-4000-8000-000000000002', 'Rallis India',        'Sulfuric Acid',       45,  40, 60, current_date - 20, current_date + 1,   8),
  ('dec00000-0001-4000-8000-000000000003', 'PI Industries',       'Hydrochloric Acid',   70,  36, 45, current_date - 90, current_date + 12, 15),
  ('dec00000-0001-4000-8000-000000000004', 'Bayer CropScience',   'Phosphoric Acid',    100,  62, 75, current_date - 25, current_date + 10,  6),
  ('dec00000-0001-4000-8000-000000000005', 'Sumitomo Chemical',   'Acetic Acid',         75,  50, 90, current_date - 10, current_date + 19,  4),
  ('dec00000-0001-4000-8000-000000000006', 'Dow Chemical',        'Sodium Carbonate',    90,  45, 55, current_date - 60, current_date + 14,  5),
  ('dec00000-0001-4000-8000-000000000007', 'BASF India',          'Hydrogen Peroxide',   65,  58, 48, current_date - 30, current_date + 7,   5),
  ('dec00000-0001-4000-8000-000000000008', 'Syngenta',            'Potassium Hydroxide', 55,  50, 44, current_date - 50, current_date + 3,  11),
  -- forecast-only clients (no orders yet)
  ('dec00000-0001-4000-8000-000000000009', 'Adama India',         'Glyphosate Tech',     60,  48, 35, current_date - 35, current_date + 5,   7),
  ('dec00000-0001-4000-8000-000000000010', 'Nufarm India',        '2,4-D Acid',          55,  44, 40, current_date - 32, current_date + 8,   5),
  ('dec00000-0001-4000-8000-000000000011', 'Corteva Agriscience', 'Chlorpyrifos',        80,  56, 30, current_date - 28, current_date + 2,   9),
  ('dec00000-0001-4000-8000-000000000012', 'FMC Corporation',     'Lambda Cyhalothrin',  65,  52, 45, current_date - 40, current_date + 6,   6),
  ('dec00000-0001-4000-8000-000000000013', 'Indofil Industries',  'Mancozeb',            70,  46, 38, current_date - 33, current_date + 3,   8),
  ('dec00000-0001-4000-8000-000000000014', 'Excel Crop Care',     'Acephate',            65,  49, 42, current_date - 36, current_date + 4,  10),
  ('dec00000-0001-4000-8000-000000000015', 'Dhanuka Agritech',    'Imidacloprid',        58,  47, 50, current_date - 38, current_date + 6,   7),
  ('dec00000-0001-4000-8000-000000000016', 'Rashtriya Chemicals', 'Ammonia',             90,  43, 35, current_date - 31, current_date + 2,  12);

-- ---------------------------------------------------------------------------
-- orders
-- ---------------------------------------------------------------------------
insert into public.orders (
  id, po_number, client_id, product_name, total_quantity, order_date,
  po_rate_per_kg, status, notes, next_scheduled_date
) values
  (
    'dec10000-0001-4000-8000-000000000001',
    'PO#3006',
    'dec00000-0001-4000-8000-000000000001',
    'Sodium Hydroxide',
    100,
    current_date - 45,
    55,
    'partial',
    'Priority client - maintain stock',
    current_date + 1
  ),
  (
    'dec10000-0001-4000-8000-000000000002',
    'PO#3007',
    'dec00000-0001-4000-8000-000000000002',
    'Sulfuric Acid',
    50,
    current_date - 20,
    42,
    'open',
    null,
    current_date + 1
  ),
  (
    'dec10000-0001-4000-8000-000000000003',
    'PO#3005',
    'dec00000-0001-4000-8000-000000000003',
    'Hydrochloric Acid',
    75,
    current_date - 90,
    38,
    'closed',
    null,
    null
  ),
  (
    'dec10000-0001-4000-8000-000000000004',
    'PO#3008',
    'dec00000-0001-4000-8000-000000000004',
    'Phosphoric Acid',
    120,
    current_date - 25,
    65,
    'partial',
    null,
    current_date + 2
  ),
  (
    'dec10000-0001-4000-8000-000000000005',
    'PO#3004',
    'dec00000-0001-4000-8000-000000000001',
    'Nitric Acid',
    60,
    current_date - 120,
    48,
    'partial',
    'Delayed - awaiting client confirmation',
    current_date - 5
  ),
  (
    'dec10000-0001-4000-8000-000000000006',
    'PO#3009',
    'dec00000-0001-4000-8000-000000000005',
    'Acetic Acid',
    80,
    current_date - 10,
    52,
    'open',
    null,
    current_date + 4
  ),
  (
    'dec10000-0001-4000-8000-000000000007',
    'PO#3010',
    'dec00000-0001-4000-8000-000000000006',
    'Sodium Carbonate',
    90,
    current_date - 60,
    45,
    'open',
    'Overdue dispatch - awaiting client approval',
    current_date - 3
  ),
  (
    'dec10000-0001-4000-8000-000000000008',
    'PO#3011',
    'dec00000-0001-4000-8000-000000000007',
    'Hydrogen Peroxide',
    65,
    current_date - 30,
    58,
    'open',
    null,
    current_date + 1
  ),
  (
    'dec10000-0001-4000-8000-000000000009',
    'PO#3012',
    'dec00000-0001-4000-8000-000000000008',
    'Potassium Hydroxide',
    55,
    current_date - 50,
    50,
    'partial',
    'Urgent - client needs immediate dispatch',
    current_date - 8
  );

-- ---------------------------------------------------------------------------
-- dispatches (is_planned = false → shipped, true → scheduled)
-- ---------------------------------------------------------------------------
insert into public.dispatches (
  order_id, batch_no, quantity_dispatched, dispatch_date,
  invoice_raised, pricing_as_per_po, actual_price, is_planned
) values
  -- PO#3006 — partial (70T shipped, 30T planned) + price mismatch on B003
  ('dec10000-0001-4000-8000-000000000001', 'B001', 20, current_date - 30, true,  true,  null, false),
  ('dec10000-0001-4000-8000-000000000001', 'B002', 30, current_date - 15, true,  true,  null, false),
  ('dec10000-0001-4000-8000-000000000001', 'B003', 20, current_date - 5,  true,  false, 58,   false),
  ('dec10000-0001-4000-8000-000000000001', 'B004', 15, current_date + 1,  false, true,  null, true),
  ('dec10000-0001-4000-8000-000000000001', 'B005', 15, current_date + 7,  false, true,  null, true),

  -- PO#3007 — open, all planned
  ('dec10000-0001-4000-8000-000000000002', 'B009', 25, current_date + 1,  false, true, null, true),
  ('dec10000-0001-4000-8000-000000000002', 'B010', 25, current_date + 10, false, true, null, true),

  -- PO#3005 — closed (75T shipped)
  ('dec10000-0001-4000-8000-000000000003', 'B004', 25, current_date - 80, true, true, null, false),
  ('dec10000-0001-4000-8000-000000000003', 'B005', 25, current_date - 70, true, true, null, false),
  ('dec10000-0001-4000-8000-000000000003', 'B006', 25, current_date - 60, true, true, null, false),

  -- PO#3008 — partial (40 shipped, 80 planned)
  ('dec10000-0001-4000-8000-000000000004', 'B007', 40, current_date - 10, true,  true, null, false),
  ('dec10000-0001-4000-8000-000000000004', 'B011', 40, current_date + 2,  false, true, null, true),
  ('dec10000-0001-4000-8000-000000000004', 'B012', 40, current_date + 16, false, true, null, true),

  -- PO#3004 — partial overdue (30 shipped, 30 planned overdue)
  ('dec10000-0001-4000-8000-000000000005', 'B008', 30, current_date - 60, true,  true, null, false),
  ('dec10000-0001-4000-8000-000000000005', 'B013', 30, current_date - 5,  false, true, null, true),

  -- PO#3009 — open, all planned
  ('dec10000-0001-4000-8000-000000000006', 'B014', 40, current_date + 4,  false, true, null, true),
  ('dec10000-0001-4000-8000-000000000006', 'B015', 40, current_date + 18, false, true, null, true),

  -- PO#3010 — open, overdue planned slot
  ('dec10000-0001-4000-8000-000000000007', 'B016', 45, current_date - 3,  false, true, null, true),
  ('dec10000-0001-4000-8000-000000000007', 'B017', 45, current_date + 12, false, true, null, true),

  -- PO#3011 — open
  ('dec10000-0001-4000-8000-000000000008', 'B018', 35, current_date + 1,  false, true, null, true),
  ('dec10000-0001-4000-8000-000000000008', 'B019', 30, current_date + 14, false, true, null, true),

  -- PO#3012 — partial, one overdue planned
  ('dec10000-0001-4000-8000-000000000009', 'B009', 25, current_date - 40, true,  true, null, false),
  ('dec10000-0001-4000-8000-000000000009', 'B020', 30, current_date - 8,  false, true, null, true),
  ('dec10000-0001-4000-8000-000000000009', 'B021', 25, current_date + 7,  false, true, null, true);

commit;

-- Quick verify (optional — run separately)
-- select count(*) as clients from public.clients where id::text like 'dec00000-%';
-- select count(*) as orders from public.orders where id::text like 'dec10000-%';
-- select count(*) as dispatches from public.dispatches where order_id::text like 'dec10000-%';
