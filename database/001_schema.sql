-- ============================================================================
-- WHATWASIT? (Unsa Gani To?) — MySQL / MariaDB Database Schema (XAMPP)
-- Target Engine: MySQL 8.0+ / MariaDB 10.4+ (InnoDB, utf8mb4)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `whatwasit_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `whatwasit_db`;

-- ----------------------------------------------------------------------------
-- 1. USERS & ACCOUNT PREFERENCES / CLOUD PLAN
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `display_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `email_verified_at` DATETIME DEFAULT NULL,
  `google_sub` VARCHAR(128) DEFAULT NULL,
  `has_password` TINYINT(1) NOT NULL DEFAULT 1,
  `password_hash` VARCHAR(255) NOT NULL,
  `bio` VARCHAR(255) NOT NULL DEFAULT 'Capturing everyday finds, OJT logs, and ideas offline.',
  `avatar_url` VARCHAR(512) DEFAULT NULL,
  `primary_device` VARCHAR(40) NOT NULL DEFAULT 'Android',
  `resurfacing_frequency` ENUM('Daily', 'Weekly', 'Monthly', 'Manual only') NOT NULL DEFAULT 'Weekly',
  `plan_id` ENUM('free', 'plus', 'max') NOT NULL DEFAULT 'free',
  `cloud_quota_mb` INT UNSIGNED NOT NULL DEFAULT 250,
  `is_sync_enabled` TINYINT(1) NOT NULL DEFAULT 0,
  `vault_lock_enabled` TINYINT(1) NOT NULL DEFAULT 0,
  `vault_lock_hash` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  UNIQUE KEY `uq_users_google_sub` (`google_sub`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. AUTHENTICATION TOKENS (STATELESS BEARER TOKENS FOR SPA / MOBILE)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `auth_tokens` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `device_label` VARCHAR(120) NOT NULL DEFAULT 'Web Browser',
  `expires_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_auth_tokens_hash` (`token_hash`),
  KEY `idx_auth_tokens_user` (`user_id`),
  CONSTRAINT `fk_auth_tokens_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. PASSWORD RECOVERY OTP CODES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `password_resets` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(190) NOT NULL,
  `otp_code` CHAR(6) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `used_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_password_resets_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3B. EMAIL VERIFICATION CODES (REQUIRED AFTER SIGN UP BEFORE ACCESSING VAULT)
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- 4. EXPANDABLE VAULT SPACES (CATEGORIES)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `vault_spaces` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `name` VARCHAR(80) NOT NULL,
  `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_space_name` (`user_id`, `name`),
  CONSTRAINT `fk_vault_spaces_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. MEMORIES (UNIVERSAL CAPTURES + FLEXIBLE DETAILS + OCR)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `memories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `client_uid` VARCHAR(64) DEFAULT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `space_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `source_platform` VARCHAR(100) NOT NULL DEFAULT 'Quick Capture',
  `detail_kind` ENUM('price', 'duration', 'location', 'schedule', 'metric', 'custom') DEFAULT NULL,
  `detail_value` VARCHAR(100) DEFAULT NULL,
  `location` VARCHAR(160) DEFAULT NULL,
  `ocr_text` TEXT DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `image_url` VARCHAR(512) DEFAULT NULL,
  `file_size_bytes` INT UNSIGNED NOT NULL DEFAULT 0,
  `is_synced` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_memories_client_uid` (`user_id`, `client_uid`),
  KEY `idx_memories_user_created` (`user_id`, `created_at`),
  KEY `idx_memories_space` (`space_id`),
  FULLTEXT KEY `ft_memories_recall` (`title`, `ocr_text`, `notes`),
  CONSTRAINT `fk_memories_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_memories_space`
    FOREIGN KEY (`space_id`) REFERENCES `vault_spaces` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. MEMORY TAGS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `memory_tags` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `memory_id` BIGINT UNSIGNED NOT NULL,
  `tag` VARCHAR(60) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_memory_tag` (`memory_id`, `tag`),
  KEY `idx_tag_lookup` (`tag`),
  CONSTRAINT `fk_memory_tags_memory`
    FOREIGN KEY (`memory_id`) REFERENCES `memories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. COLLECTIONS (MANY-TO-MANY GOAL / PROJECT GROUPINGS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `collections` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `description` VARCHAR(255) NOT NULL DEFAULT 'Personal memory collection.',
  `is_suggested` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_collections_user` (`user_id`),
  CONSTRAINT `fk_collections_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `collection_memories` (
  `collection_id` BIGINT UNSIGNED NOT NULL,
  `memory_id` BIGINT UNSIGNED NOT NULL,
  `added_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`collection_id`, `memory_id`),
  CONSTRAINT `fk_cm_collection`
    FOREIGN KEY (`collection_id`) REFERENCES `collections` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cm_memory`
    FOREIGN KEY (`memory_id`) REFERENCES `memories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. MEMORY CONNECTIONS (MANUAL RESEARCH THREADS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `memory_connections` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `reason` VARCHAR(120) NOT NULL DEFAULT 'Related research',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_connections_user` (`user_id`),
  CONSTRAINT `fk_connections_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `connection_memories` (
  `connection_id` BIGINT UNSIGNED NOT NULL,
  `memory_id` BIGINT UNSIGNED NOT NULL,
  `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`connection_id`, `memory_id`),
  CONSTRAINT `fk_conn_mem_connection`
    FOREIGN KEY (`connection_id`) REFERENCES `memory_connections` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_conn_mem_memory`
    FOREIGN KEY (`memory_id`) REFERENCES `memories` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. RESURFACING PROMPTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `resurfacing_prompts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `memory_id` BIGINT UNSIGNED DEFAULT NULL,
  `kind` ENUM('memory', 'collection', 'connection') NOT NULL DEFAULT 'memory',
  `prompt_text` VARCHAR(255) NOT NULL,
  `meta_text` VARCHAR(120) NOT NULL DEFAULT '',
  `target_route` VARCHAR(120) NOT NULL DEFAULT '/dashboard',
  `is_snoozed` TINYINT(1) NOT NULL DEFAULT 0,
  `is_dismissed` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_resurfacing_user` (`user_id`, `is_dismissed`, `is_snoozed`),
  CONSTRAINT `fk_resurfacing_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_resurfacing_memory`
    FOREIGN KEY (`memory_id`) REFERENCES `memories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. MEMORY BOOKS (PER-SPACE PORTFOLIO COMPILATION SETTINGS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `memory_books` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `space_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `subtitle` VARCHAR(255) NOT NULL DEFAULT '',
  `author_name` VARCHAR(120) NOT NULL DEFAULT '',
  `sequence_order` ENUM('chronological', 'newest', 'custom') NOT NULL DEFAULT 'chronological',
  `custom_order_json` JSON DEFAULT NULL,
  `excluded_ids_json` JSON DEFAULT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_book_user_space` (`user_id`, `space_id`),
  CONSTRAINT `fk_books_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_books_space`
    FOREIGN KEY (`space_id`) REFERENCES `vault_spaces` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
