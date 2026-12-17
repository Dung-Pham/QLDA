-- ============================================================================
-- QLDA - Technology Project & AI Virtual Tech Office
-- Complete MySQL 8.0+ Normalized Schema (15 Tables)
-- Charset: utf8mb4 / Collation: utf8mb4_unicode_ci
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `qlda`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `qlda`;

-- 1. Departments
CREATE TABLE IF NOT EXISTS `departments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `lead_name` VARCHAR(120) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_departments_code` (`code`),
  UNIQUE KEY `uq_departments_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Users
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_code` VARCHAR(32) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(180) NOT NULL,
  `password_hash` VARCHAR(255) DEFAULT NULL,
  `department_id` BIGINT UNSIGNED DEFAULT NULL,
  `side` ENUM('tech', 'dept', 'exec') NOT NULL DEFAULT 'dept',
  `role_title` VARCHAR(120) NOT NULL,
  `permission_level` ENUM('admin', 'lead', 'member', 'viewer') NOT NULL DEFAULT 'member',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_employee_code` (`employee_code`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_department_id` (`department_id`),
  CONSTRAINT `fk_users_department`
    FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Intake Requests (Yêu cầu khởi tạo dự án từ các phòng ban)
CREATE TABLE IF NOT EXISTS `intake_requests` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `req_code` VARCHAR(32) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `department_id` BIGINT UNSIGNED DEFAULT NULL,
  `department_name` VARCHAR(150) NOT NULL,
  `owner_name` VARCHAR(120) NOT NULL,
  `problem_statement` TEXT NOT NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'Chờ đánh giá',
  `status_class` VARCHAR(32) NOT NULL DEFAULT 'warn',
  `template_mode` ENUM('pending', 'standard', 'quick', 'rejected') NOT NULL DEFAULT 'pending',
  `created_project_code` VARCHAR(32) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_intake_req_code` (`req_code`),
  KEY `idx_intake_department_id` (`department_id`),
  KEY `idx_intake_status` (`status`),
  CONSTRAINT `fk_intake_department`
    FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Projects
CREATE TABLE IF NOT EXISTS `projects` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `project_code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `department_id` BIGINT UNSIGNED DEFAULT NULL,
  `department_name` VARCHAR(150) NOT NULL,
  `co_depts_json` JSON DEFAULT NULL,
  `template` ENUM('standard', 'quick') NOT NULL DEFAULT 'standard',
  `on_hold` TINYINT(1) NOT NULL DEFAULT 0,
  `ui_approved` TINYINT(1) NOT NULL DEFAULT 0,
  `swimlane_approved` TINYINT(1) NOT NULL DEFAULT 0,
  `signed_off` TINYINT(1) NOT NULL DEFAULT 0,
  `tech_lead` VARCHAR(120) NOT NULL,
  `dept_lead` VARCHAR(120) NOT NULL,
  `deadline` VARCHAR(32) DEFAULT NULL,
  `stage_idx` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `status` VARCHAR(64) NOT NULL,
  `status_class` VARCHAR(32) NOT NULL DEFAULT 'info',
  `waiting_label` VARCHAR(120) DEFAULT NULL,
  `waiting_class` VARCHAR(32) DEFAULT 'info',
  `version` VARCHAR(32) NOT NULL DEFAULT 'v0.1',
  `arch_stack` VARCHAR(255) DEFAULT NULL,
  `arch_core` VARCHAR(255) DEFAULT NULL,
  `why_json` JSON DEFAULT NULL,
  `swimlane_json` JSON DEFAULT NULL,
  `wireframe_json` JSON DEFAULT NULL,
  `erd_json` JSON DEFAULT NULL,
  `idea_json` JSON DEFAULT NULL,
  `report_json` JSON DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_projects_code` (`project_code`),
  KEY `idx_projects_department_id` (`department_id`),
  KEY `idx_projects_stage_idx` (`stage_idx`),
  CONSTRAINT `fk_projects_department`
    FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Project Members
CREATE TABLE IF NOT EXISTS `project_members` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `project_id` BIGINT UNSIGNED NOT NULL,
  `user_id` BIGINT UNSIGNED DEFAULT NULL,
  `member_name` VARCHAR(120) NOT NULL,
  `role_label` VARCHAR(120) NOT NULL,
  `side` ENUM('tech', 'dept', 'exec') NOT NULL DEFAULT 'tech',
  `permission` VARCHAR(64) NOT NULL DEFAULT 'Edit',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_project_members_project_id` (`project_id`),
  KEY `idx_project_members_user_id` (`user_id`),
  CONSTRAINT `fk_project_members_project`
    FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_project_members_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Features / Scope Items
CREATE TABLE IF NOT EXISTS `features` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `project_id` BIGINT UNSIGNED NOT NULL,
  `feature_code` VARCHAR(32) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `acceptance_criteria` TEXT NOT NULL,
  `target_version` VARCHAR(32) NOT NULL DEFAULT 'v1.0',
  `uat_status` VARCHAR(64) NOT NULL DEFAULT 'Chưa UAT',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_features_project_code` (`project_id`, `feature_code`),
  KEY `idx_features_project_id` (`project_id`),
  CONSTRAINT `fk_features_project`
    FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Documents (BRD, Wireframe, ERD, Test Plan, Sign-off)
CREATE TABLE IF NOT EXISTS `documents` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `project_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `doc_type` VARCHAR(64) NOT NULL,
  `version` VARCHAR(32) NOT NULL DEFAULT 'v1.0',
  `approver` VARCHAR(120) NOT NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'Chờ duyệt',
  `status_class` VARCHAR(32) NOT NULL DEFAULT 'warn',
  `is_pending` TINYINT(1) NOT NULL DEFAULT 1,
  `content_url` VARCHAR(512) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_documents_project_id` (`project_id`),
  KEY `idx_documents_pending` (`is_pending`),
  CONSTRAINT `fk_documents_project`
    FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Tasks / Backlog Items
CREATE TABLE IF NOT EXISTS `tasks` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `project_id` BIGINT UNSIGNED NOT NULL,
  `task_code` VARCHAR(32) NOT NULL,
  `feature_code` VARCHAR(32) DEFAULT NULL,
  `sprint_name` VARCHAR(64) DEFAULT NULL,
  `title` VARCHAR(255) NOT NULL,
  `assignee` VARCHAR(120) NOT NULL,
  `side` ENUM('tech', 'dept') NOT NULL DEFAULT 'tech',
  `start_date` VARCHAR(32) DEFAULT NULL,
  `end_date` VARCHAR(32) DEFAULT NULL,
  `story_points` TINYINT UNSIGNED NOT NULL DEFAULT 3,
  `status` ENUM('backlog', 'doing', 'review', 'waiting', 'blocked', 'done') NOT NULL DEFAULT 'backlog',
  `dependency_code` VARCHAR(32) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tasks_project_code` (`project_id`, `task_code`),
  KEY `idx_tasks_project_status` (`project_id`, `status`),
  CONSTRAINT `fk_tasks_project`
    FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. UAT Issues & Test Cases
CREATE TABLE IF NOT EXISTS `uat_issues` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `project_id` BIGINT UNSIGNED NOT NULL,
  `uat_code` VARCHAR(32) NOT NULL,
  `description` TEXT NOT NULL,
  `label` VARCHAR(64) NOT NULL,
  `label_class` VARCHAR(32) NOT NULL DEFAULT 'warn',
  `action_note` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_uat_project_code` (`project_id`, `uat_code`),
  KEY `idx_uat_project_id` (`project_id`),
  CONSTRAINT `fk_uat_project`
    FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Releases
CREATE TABLE IF NOT EXISTS `releases` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `project_id` BIGINT UNSIGNED NOT NULL,
  `version` VARCHAR(32) NOT NULL,
  `description` TEXT NOT NULL,
  `status` VARCHAR(64) NOT NULL,
  `status_class` VARCHAR(32) NOT NULL DEFAULT 'info',
  `released_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_releases_project_id` (`project_id`),
  CONSTRAINT `fk_releases_project`
    FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Change Requests (CR)
CREATE TABLE IF NOT EXISTS `change_requests` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `project_id` BIGINT UNSIGNED NOT NULL,
  `cr_code` VARCHAR(32) NOT NULL,
  `description` TEXT NOT NULL,
  `impact_analysis` VARCHAR(255) NOT NULL,
  `target_release` VARCHAR(64) NOT NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'Chờ duyệt CR',
  `is_pending` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cr_project_code` (`project_id`, `cr_code`),
  KEY `idx_cr_project_id` (`project_id`),
  CONSTRAINT `fk_cr_project`
    FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Comments / Discussion Threads
CREATE TABLE IF NOT EXISTS `comments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `project_id` BIGINT UNSIGNED NOT NULL,
  `author_name` VARCHAR(120) NOT NULL,
  `display_time` VARCHAR(64) NOT NULL,
  `tag` VARCHAR(64) DEFAULT NULL,
  `body` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_comments_project_id` (`project_id`),
  CONSTRAINT `fk_comments_project`
    FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Activities / Audit Logs
CREATE TABLE IF NOT EXISTS `activities` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `project_id` BIGINT UNSIGNED DEFAULT NULL,
  `actor_name` VARCHAR(120) NOT NULL DEFAULT 'System',
  `action_type` VARCHAR(64) NOT NULL DEFAULT 'LOG',
  `message` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_activities_project_id` (`project_id`),
  KEY `idx_activities_created_at` (`created_at`),
  CONSTRAINT `fk_activities_project`
    FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. App State Store (Snapshot / Versioned Workspace Backup)
CREATE TABLE IF NOT EXISTS `app_state_store` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `snapshot_key` VARCHAR(64) NOT NULL,
  `schema_version` VARCHAR(32) NOT NULL DEFAULT '1.0.0',
  `state_json` LONGTEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_app_state_snapshot_key` (`snapshot_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Runtime Key-Value Store (Used by database.js for atomic state persistence)
CREATE TABLE IF NOT EXISTS `qlda_kv_store` (
  `state_key` VARCHAR(64) NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`state_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
