-- ============================================================================
-- WHATWASIT? — Demo Seed Data (Optional — import after 001_schema.sql)
-- Demo Account: demo@whatwasit.app / WhatWasIT!2026
-- ============================================================================

USE `whatwasit_db`;

-- 1. Seed Demo User (password: WhatWasIT!2026 — pre-verified)
INSERT INTO `users` (`id`, `display_name`, `email`, `email_verified_at`, `password_hash`, `bio`, `primary_device`, `resurfacing_frequency`, `plan_id`, `cloud_quota_mb`, `is_sync_enabled`)
VALUES (
  1,
  'Demo User',
  'demo@whatwasit.app',
  NOW(),
  '$2y$10$faus4DfNsTyKhI/fWMr.b.k22BB7xQyg7NH6.T6W23jqNslx9/cVy',
  'Capturing everyday finds, OJT logs, and ideas offline.',
  'Android',
  'Weekly',
  'free',
  250,
  0
)
ON DUPLICATE KEY UPDATE `display_name` = VALUES(`display_name`), `email_verified_at` = COALESCE(`email_verified_at`, NOW());

-- 2. Seed Default Expandable Vault Spaces
INSERT IGNORE INTO `vault_spaces` (`id`, `user_id`, `name`, `sort_order`) VALUES
  (1, 1, 'Shopping', 1),
  (2, 1, 'OJT Tracker', 2),
  (3, 1, 'Places', 3),
  (4, 1, 'Learning', 4),
  (5, 1, 'Food', 5),
  (6, 1, 'Fitness', 6),
  (7, 1, 'Ideas', 7),
  (8, 1, 'Personal', 8);

-- 3. Seed Sample Memories
INSERT IGNORE INTO `memories` (`id`, `client_uid`, `user_id`, `space_id`, `title`, `source_platform`, `detail_kind`, `detail_value`, `location`, `ocr_text`, `notes`, `file_size_bytes`, `is_synced`, `created_at`) VALUES
  (1, 'mem-ojt', 1, 2, 'OJT Hours Log — Week 4 DTR', 'Camera Photo', 'duration', '8 hrs', 'Frontend Dev Team', 'Daily Time Record OJT Hours Log 8:00 AM - 5:00 PM Total 144/486 hrs', 'Completed dashboard skeleton & modal refactor. Supervisor signed Week 4 sheet.', 412000, 0, NOW() - INTERVAL 2 HOUR),
  (2, 'mem-fit', 1, 6, 'Morning 5.2 km Tempo Run', 'Watch Photo', 'metric', '5.2 km', 'BGC Greenway', '5.2 km 26:18 avg pace 5:03/km', 'New personal best pace on morning loop before work.', 385000, 0, NOW() - INTERVAL 1 DAY),
  (3, 'mem-4', 1, 1, 'New Balance 9060 Sea Salt', 'Store Photo', 'price', '₱8,495', 'BGC Flagship', 'New Balance 9060 Sea Salt US 9.5', 'Super comfy colorway spotted on shelf.', 450000, 0, NOW() - INTERVAL 2 DAY),
  (4, 'mem-1', 1, 1, 'Keychron Q1 Pro Matte Black', 'TikTok Screenshot', 'price', '₱11,490', NULL, 'Wireless QMK/VIA Aluminum Mechanical Keyboard Hot-swappable', 'Saw this in a minimalist desk tour. Wait for payday sale.', 390000, 0, NOW() - INTERVAL 6 DAY),
  (5, 'mem-2', 1, 5, 'Ramen Nagi — Westgate', 'Camera Photo', NULL, NULL, 'Westgate Alabang', 'Black King Tonkotsu Ramen Chashu Menu', 'Alex recommended the Black King broth. Go before 7 PM.', 420000, 0, NOW() - INTERVAL 12 DAY),
  (6, 'mem-3', 1, 4, 'React Native Reanimated Guide', 'Instagram Screenshot', 'duration', '45 mins', NULL, 'useSharedValue withSpring layout animations App.tsx', 'Great reference for smooth mobile sheet gestures.', 310000, 0, NOW() - INTERVAL 21 DAY),
  (7, 'mem-5', 1, 1, 'Minimalist Monitor Light Bar', 'Facebook Screenshot', 'price', '₱2,150', NULL, 'Asymmetric Desk Lamp USB-C Dimmer', 'Pairs well with the Keychron desk setup.', 295000, 0, NOW() - INTERVAL 24 DAY);

-- 4. Seed Tags
INSERT IGNORE INTO `memory_tags` (`memory_id`, `tag`) VALUES
  (1, 'ojt'), (1, 'hours'), (1, 'dtr'),
  (2, 'fitness'), (2, 'running'), (2, 'pr'),
  (3, 'sneakers'), (3, 'shoes'), (3, 'wishlist'),
  (4, 'keyboard'), (4, 'desk'), (4, 'wishlist'),
  (5, 'ramen'), (5, 'friends'), (5, 'dinner'),
  (6, 'react-native'), (6, 'code'), (6, 'tutorial'),
  (7, 'desk'), (7, 'lighting');

-- 5. Seed Collections
INSERT IGNORE INTO `collections` (`id`, `user_id`, `name`, `description`, `is_suggested`) VALUES
  (1, 1, 'Things I Want to Buy', 'Desk gear, sneakers, and store finds to track prices.', 0),
  (2, 1, 'Weekend Plans', 'Unfinished spots and shopping stops for the weekend.', 1);

INSERT IGNORE INTO `collection_memories` (`collection_id`, `memory_id`) VALUES
  (1, 3), (1, 4), (1, 7),
  (2, 3), (2, 5);

-- 6. Seed Manual Connection Thread
INSERT IGNORE INTO `memory_connections` (`id`, `user_id`, `title`, `reason`) VALUES
  (1, 1, 'Weekend Outing Plan', 'Same itinerary');

INSERT IGNORE INTO `connection_memories` (`connection_id`, `memory_id`, `sort_order`) VALUES
  (1, 5, 1), (1, 3, 2);

-- 7. Seed Resurfacing Prompts
INSERT IGNORE INTO `resurfacing_prompts` (`id`, `user_id`, `memory_id`, `kind`, `prompt_text`, `meta_text`, `target_route`) VALUES
  (1, 1, 4, 'memory', 'You saved Keychron Q1 Pro Matte Black 6 days ago.', 'Shopping · ₱11,490', '/dashboard'),
  (2, 1, 3, 'collection', 'You have an unfinished collection called Weekend Plans.', 'Collection · 2 memories', '/dashboard/collections'),
  (3, 1, 7, 'connection', '2 items linked to your Desk & Gear Research thread.', 'Connections · Shared #desk', '/dashboard/connections');
