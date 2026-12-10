-- KelasSync 07TPLP017 MySQL / MariaDB Schema
-- Import file ini ke phpMyAdmin (lokal XAMPP/Laragon maupun cPanel Hosting)

CREATE DATABASE IF NOT EXISTS `kelassync_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `kelassync_db`;

CREATE TABLE IF NOT EXISTS `class_settings` (
  `id` TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  `class_name` VARCHAR(100) NOT NULL DEFAULT '07TPLP017',
  `semester_label` VARCHAR(100) NOT NULL DEFAULT 'Semester Berjalan',
  `university_name` VARCHAR(150) NOT NULL DEFAULT 'Universitas Pamulang',
  `program_study` VARCHAR(150) NOT NULL DEFAULT 'Teknik Informatika',
  `telegram_config` LONGTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `class_settings` (
  `id`, `class_name`, `semester_label`, `university_name`, `program_study`, `telegram_config`
) VALUES (
  1,
  '07TPLP017',
  'Semester Berjalan',
  'Universitas Pamulang',
  'Teknik Informatika',
  '{"botName":"KelasSync 07TPLP017 Bot","botUsername":"@Kelas07TPLP017_Bot","chatId":"","hasCustomToken":false,"autoRemindHMinus1":true,"connectedGroupTitle":"Grup Kelas 07TPLP017","webAppUrl":""}'
);

CREATE TABLE IF NOT EXISTS `members` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `nim` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `role` ENUM('pengurus', 'anggota') NOT NULL DEFAULT 'anggota',
  `jabatan` VARCHAR(100) NOT NULL DEFAULT 'Anggota Kelas',
  `telegram_username` VARCHAR(100) NOT NULL DEFAULT '',
  `telegram_chat_id` VARCHAR(100) NULL,
  `email` VARCHAR(150) NOT NULL DEFAULT '',
  `phone` VARCHAR(50) NOT NULL DEFAULT '-',
  `avatar_initials` VARCHAR(10) NOT NULL DEFAULT 'A',
  `avatar_url` LONGTEXT NULL,
  `password_hash` TEXT NULL,
  `sort_order` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lecturers` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `nidn` VARCHAR(50) NOT NULL DEFAULT '',
  `name` VARCHAR(150) NOT NULL,
  `courses` LONGTEXT NOT NULL,
  `email` VARCHAR(150) NOT NULL DEFAULT '',
  `phone` VARCHAR(50) NOT NULL DEFAULT '-',
  `office_room` VARCHAR(100) NOT NULL DEFAULT '',
  `consultation_hours` VARCHAR(150) NOT NULL DEFAULT '',
  `sort_order` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `schedules` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `course_code` VARCHAR(50) NOT NULL,
  `course_name` VARCHAR(150) NOT NULL,
  `lecturer_id` VARCHAR(64) NOT NULL,
  `day_of_week` VARCHAR(20) NOT NULL,
  `start_time` VARCHAR(20) NOT NULL,
  `end_time` VARCHAR(20) NOT NULL,
  `room` VARCHAR(100) NOT NULL,
  `sks` INT NOT NULL DEFAULT 2,
  `semester` INT NOT NULL DEFAULT 7,
  `sort_order` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `tasks` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `week_number` INT NOT NULL DEFAULT 1,
  `course_id` VARCHAR(64) NOT NULL DEFAULT 'umum',
  `course_name` VARCHAR(150) NOT NULL,
  `lecturer_name` VARCHAR(150) NOT NULL DEFAULT '',
  `title` VARCHAR(255) NOT NULL,
  `description` LONGTEXT NOT NULL,
  `due_date` VARCHAR(100) NOT NULL,
  `priority` VARCHAR(30) NOT NULL DEFAULT 'normal',
  `created_by` VARCHAR(64) NOT NULL,
  `attachment_url` TEXT NULL,
  `completions` LONGTEXT NOT NULL,
  `last_telegram_reminder_at` VARCHAR(100) NULL,
  `sort_order` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `forum_posts` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `task_id` VARCHAR(64) NOT NULL,
  `task_title` VARCHAR(255) NOT NULL,
  `course_name` VARCHAR(150) NOT NULL,
  `author_id` VARCHAR(64) NOT NULL,
  `author_name` VARCHAR(150) NOT NULL,
  `author_nim` VARCHAR(50) NOT NULL,
  `author_role` ENUM('pengurus', 'anggota') NOT NULL DEFAULT 'anggota',
  `category` VARCHAR(50) NOT NULL DEFAULT 'diskusi',
  `title` VARCHAR(255) NOT NULL,
  `content` LONGTEXT NOT NULL,
  `reference_url` TEXT NULL,
  `code_snippet` LONGTEXT NULL,
  `attachments` LONGTEXT NULL,
  `upvoted_by_ids` LONGTEXT NOT NULL,
  `created_at` VARCHAR(100) NOT NULL,
  `replies` LONGTEXT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `broadcasts` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `content` LONGTEXT NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `sender_id` VARCHAR(64) NOT NULL,
  `sender_name` VARCHAR(150) NOT NULL,
  `sender_role` ENUM('pengurus', 'anggota') NOT NULL DEFAULT 'pengurus',
  `sent_to_telegram` TINYINT(1) NOT NULL DEFAULT 0,
  `telegram_status_text` VARCHAR(255) NOT NULL DEFAULT '',
  `created_at` VARCHAR(100) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `attendance_sessions` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `course_id` VARCHAR(64) NOT NULL,
  `course_name` VARCHAR(150) NOT NULL,
  `meeting_number` INT NOT NULL DEFAULT 1,
  `date` VARCHAR(50) NOT NULL,
  `topic` VARCHAR(255) NOT NULL,
  `is_open` TINYINT(1) NOT NULL DEFAULT 1,
  `records` LONGTEXT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `saved_groups` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `course_name` VARCHAR(150) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `created_at` VARCHAR(100) NOT NULL,
  `groups_data` LONGTEXT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `telegram_logs` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `type` VARCHAR(50) NOT NULL,
  `sender_title` VARCHAR(150) NOT NULL,
  `text` LONGTEXT NOT NULL,
  `timestamp` VARCHAR(100) NOT NULL,
  `delivered_via_real_api` TINYINT(1) NOT NULL DEFAULT 0,
  `chat_target` VARCHAR(255) NOT NULL DEFAULT '',
  `sort_order` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `direct_messages` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `sender_id` VARCHAR(64) NOT NULL,
  `receiver_id` VARCHAR(64) NOT NULL,
  `content` LONGTEXT NOT NULL,
  `created_at` VARCHAR(100) NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
