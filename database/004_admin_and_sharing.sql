-- ============================================================================
-- WHATWASIT? — Migration 004:
--   Part A: User-Side Memory Feed & Private Sharing Schema Update
--   Part B: Isolated Admin Accounts, Sessions & Pricing Plans
-- ============================================================================

USE `whatwasit_db`;

-- ============================================================================
-- PART A: USER-SIDE MEMORY FEED & PRIVATE USER-TO-USER SHARING
-- ============================================================================
CREATE TABLE IF NOT EXISTS `memory_user_shares` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `memory_id` BIGINT UNSIGNED NOT NULL,
  `owner_user_id` BIGINT UNSIGNED NOT NULL,
  `recipient_user_id` BIGINT UNSIGNED NOT NULL,
  `note` VARCHAR(255) NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_memory_recipient` (`memory_id`, `recipient_user_id`),
  KEY `idx_share_recipient` (`recipient_user_id`),
  KEY `idx_share_owner` (`owner_user_id`),
  KEY `idx_share_memory` (`memory_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- PART B: ISOLATED ADMIN ACCOUNTS, SESSIONS & PRICING PLANS
-- ============================================================================
CREATE TABLE IF NOT EXISTS `admins` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(80) NULL,
  `display_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(40) NOT NULL DEFAULT 'super_admin',
  `last_login_at` DATETIME NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_admins_username` (`username`),
  UNIQUE KEY `uniq_admins_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `admins`
  ADD COLUMN IF NOT EXISTS `username` VARCHAR(80) NULL AFTER `id`;

-- Seed / update primary Super Admin (bcrypt-hashed password)
INSERT INTO `admins` (`username`, `display_name`, `email`, `password_hash`, `role`)
VALUES (
  'whatwasit@admin_marcelo',
  'Rodrigo Marcelo',
  'rodrigomarcelo643@gmail.com',
  '$2y$10$7PYsgmMSEqyCnUiE0JpPPuE8o/hT69aOqaNDJDy2660On1LQ1yQfS',
  'super_admin'
)
ON DUPLICATE KEY UPDATE
  `username` = VALUES(`username`),
  `display_name` = VALUES(`display_name`),
  `password_hash` = VALUES(`password_hash`),
  `role` = 'super_admin';

CREATE TABLE IF NOT EXISTS `admin_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `admin_id` BIGINT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `device_label` VARCHAR(120) NOT NULL DEFAULT 'Admin Web',
  `expires_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_admin_sessions_token` (`token_hash`),
  KEY `idx_admin_sessions_admin` (`admin_id`),
  CONSTRAINT `fk_admin_sessions_admin`
    FOREIGN KEY (`admin_id`) REFERENCES `admins` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pricing_plans` (
  `plan_id` VARCHAR(32) NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `tagline` VARCHAR(255) NOT NULL,
  `monthly_price_php` INT NOT NULL DEFAULT 0,
  `yearly_price_php` INT NOT NULL DEFAULT 0,
  `quota_mb` INT NOT NULL DEFAULT 250,
  `device_limit_label` VARCHAR(80) NOT NULL DEFAULT 'Up to 2 devices',
  `is_popular` TINYINT(1) NOT NULL DEFAULT 0,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`plan_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `pricing_plans`
  (`plan_id`, `name`, `tagline`, `monthly_price_php`, `yearly_price_php`, `quota_mb`, `device_limit_label`, `is_popular`)
VALUES
  ('free', 'Free Vault', 'Unlimited offline captures, Local AI & starter cloud sync.', 0, 0, 250, 'Up to 2 devices', 0),
  ('plus', 'Vault Plus', 'Cloud Smart AI Boost + 5 GB sync across all devices.', 129, 107, 5120, 'Unlimited devices', 1),
  ('max', 'Vault Max', 'Heavy photo libraries, study archives & power users.', 299, 249, 20480, 'Unlimited devices', 0);

-- ============================================================================
-- PART C: SECURITY AUDIT LOGS & EDITABLE LEGAL POLICIES (TERMS & PRIVACY)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `system_audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_type` VARCHAR(24) NOT NULL DEFAULT 'admin',
  `actor_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `actor_label` VARCHAR(160) NOT NULL,
  `action` VARCHAR(80) NOT NULL,
  `target_label` VARCHAR(190) NULL DEFAULT NULL,
  `severity` VARCHAR(20) NOT NULL DEFAULT 'info',
  `ip_address` VARCHAR(64) NULL DEFAULT NULL,
  `user_agent` VARCHAR(255) NULL DEFAULT NULL,
  `details` TEXT NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_created` (`created_at`),
  KEY `idx_audit_severity` (`severity`),
  KEY `idx_audit_action` (`action`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `legal_documents` (
  `doc_key` VARCHAR(32) NOT NULL,
  `title` VARCHAR(140) NOT NULL,
  `version_label` VARCHAR(40) NOT NULL DEFAULT 'v1.0',
  `content` MEDIUMTEXT NOT NULL,
  `updated_by_name` VARCHAR(120) NULL DEFAULT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`doc_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `legal_documents` (`doc_key`, `title`, `version_label`, `content`, `updated_by_name`)
VALUES
  (
    'terms',
    'Terms of Service',
    'v1.0',
    'Welcome to WhatWasIT? (Unsa Gani To?). By creating an account or using the WhatWasIT? desktop, mobile, or web application, you agree to these Terms of Service.\n\n1. Your Memory Vault\nYou retain full ownership of all screenshots, photos, notes, and files you save locally or sync to WhatWasIT? Cloud.\n\n2. Acceptable Use\nYou agree not to misuse the platform, attempt unauthorized access, or upload unlawful content.\n\n3. Subscriptions & Billing\nFree Vault is available at no cost. Paid tiers (Vault Plus and Vault Max) renew according to your chosen monthly or annual billing cycle and may be canceled at any time.\n\n4. Contact\nFor questions regarding these terms, contact support@whatwasit.app.',
    'System'
  ),
  (
    'privacy',
    'Privacy Policy',
    'v1.0',
    'Your memories belong to you. WhatWasIT? is designed with a local-first architecture so your personal captures stay private.\n\n1. Local-First Storage\nBy default, memories saved on your device remain stored locally unless you explicitly enable Cloud Sync.\n\n2. Cloud Sync & Private Sharing\nWhen Cloud Sync is enabled, your synced memories are stored securely so you can access them across your devices or share specific items with verified members you select.\n\n3. Data Usage\nWe never sell your personal memories, screenshots, or contact information to third parties.\n\n4. Account Deletion\nYou may export or permanently delete your vault data at any time from Vault Settings.',
    'System'
  );
