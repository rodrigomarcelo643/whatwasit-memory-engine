-- ============================================================================
-- WHATWASIT? — Migration 003: Email Verification & Google OAuth Columns
-- Run this ONLY if you already imported an earlier version of 001_schema.sql
-- ============================================================================

USE `whatwasit_db`;

ALTER TABLE `users`
  ADD COLUMN IF NOT EXISTS `email_verified_at` DATETIME DEFAULT NULL AFTER `email`,
  ADD COLUMN IF NOT EXISTS `google_sub` VARCHAR(128) DEFAULT NULL AFTER `email_verified_at`,
  ADD COLUMN IF NOT EXISTS `has_password` TINYINT(1) NOT NULL DEFAULT 1 AFTER `google_sub`,
  ADD COLUMN IF NOT EXISTS `vault_lock_enabled` TINYINT(1) NOT NULL DEFAULT 0 AFTER `is_sync_enabled`,
  ADD COLUMN IF NOT EXISTS `vault_lock_hash` VARCHAR(255) DEFAULT NULL AFTER `vault_lock_enabled`;

CREATE TABLE IF NOT EXISTS `email_verifications` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `code` CHAR(6) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `verified_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_email_verifications_lookup` (`email`, `code`),
  CONSTRAINT `fk_email_verifications_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Keep seeded demo user verified
UPDATE `users` SET `email_verified_at` = NOW() WHERE `email` = 'demo@whatwasit.app' AND `email_verified_at` IS NULL;
