-- =====================================================================
-- AralTanaw: Video Lessons with Progress
-- Developer: Sheen Alexes Laure (BSIT-3C)
-- Activity #3 - database.sql
--
-- IMPORTANT: Select YOUR OWN database in phpMyAdmin before importing,
-- and use the same name in your PHP config file. This script drops and
-- recreates its project tables, so do not import into a shared database.
-- =====================================================================

-- Drop in child-to-parent order so re-importing never hits FK errors
DROP TABLE IF EXISTS `progress_records`;
DROP TABLE IF EXISTS `enrollments`;
DROP TABLE IF EXISTS `lessons`;
DROP TABLE IF EXISTS `courses`;
DROP TABLE IF EXISTS `users`;

-- ---------------------------------------------------------------------
-- USERS (login + roles)
-- ---------------------------------------------------------------------
CREATE TABLE `users` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name`     VARCHAR(100) NOT NULL,
  `email`         VARCHAR(150) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,           -- store password_hash() output, never plain text
  `role`          ENUM('instructor','learner') NOT NULL DEFAULT 'learner',
  `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- COURSES (owned by an instructor; learners only see 'published')
-- ---------------------------------------------------------------------
CREATE TABLE `courses` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title`         VARCHAR(150) NOT NULL,
  `description`   TEXT NULL,
  `instructor_id` INT UNSIGNED NOT NULL,
  `status`        ENUM('draft','published') NOT NULL DEFAULT 'draft',
  `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_courses_instructor` (`instructor_id`),
  CONSTRAINT `fk_courses_instructor`
    FOREIGN KEY (`instructor_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- LESSONS (ordered inside a course; order drives sequential unlocking)
-- ---------------------------------------------------------------------
CREATE TABLE `lessons` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `course_id`    INT UNSIGNED NOT NULL,
  `title`        VARCHAR(150) NOT NULL,
  `video_link`   VARCHAR(500) NOT NULL,
  `lesson_order` INT UNSIGNED NOT NULL,
  `created_at`   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_lessons_course_order` (`course_id`, `lesson_order`),  -- no two lessons share a position
  CONSTRAINT `fk_lessons_course`
    FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
    ON DELETE CASCADE,
  CONSTRAINT `chk_lessons_order_positive` CHECK (`lesson_order` >= 1)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- ENROLLMENTS (supports the rule "learners enroll themselves")
-- Not in the README's resource list, but the rules need somewhere to
-- record who is enrolled in what. Drop it if your instructor says no.
-- ---------------------------------------------------------------------
CREATE TABLE `enrollments` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `learner_id`  INT UNSIGNED NOT NULL,
  `course_id`   INT UNSIGNED NOT NULL,
  `enrolled_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_enrollment` (`learner_id`, `course_id`),             -- cannot enroll twice
  CONSTRAINT `fk_enroll_learner`
    FOREIGN KEY (`learner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_enroll_course`
    FOREIGN KEY (`course_id`)  REFERENCES `courses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- PROGRESS RECORDS (one row per learner per lesson)
-- ---------------------------------------------------------------------
CREATE TABLE `progress_records` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `learner_id` INT UNSIGNED NOT NULL,
  `lesson_id`  INT UNSIGNED NOT NULL,
  `status`     ENUM('not_started','in_progress','completed') NOT NULL DEFAULT 'not_started',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_progress_learner_lesson` (`learner_id`, `lesson_id`), -- no duplicate/forged second record
  CONSTRAINT `fk_progress_learner`
    FOREIGN KEY (`learner_id`) REFERENCES `users` (`id`)   ON DELETE CASCADE,
  CONSTRAINT `fk_progress_lesson`
    FOREIGN KEY (`lesson_id`)  REFERENCES `lessons` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
-- SAMPLE DATA (everything below should PASS and import with no errors)
-- DEMO ONLY: all sample accounts use the public password "password".
-- Do not import these accounts into a publicly accessible staging/production DB.
-- (hash is a standard bcrypt of "password"; replace with your own
--  password_hash() output when you build the register page)
-- =====================================================================

INSERT INTO `users` (`id`, `full_name`, `email`, `password_hash`, `role`) VALUES
(1, 'Maria Santos',  'maria.instructor@tcc.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'instructor'),
(2, 'Jose Reyes',    'jose.instructor@tcc.edu.ph',  '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'instructor'),
(3, 'Ana Dela Cruz', 'ana.learner@tcc.edu.ph',      '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'learner'),
(4, 'Ben Garcia',    'ben.learner@tcc.edu.ph',      '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'learner'),
(5, 'Carla Mendoza', 'carla.learner@tcc.edu.ph',    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'learner');

INSERT INTO `courses` (`id`, `title`, `description`, `instructor_id`, `status`) VALUES
(1, 'Intro to PHP',        'Server-side basics: variables, forms, sessions.',  1, 'published'),
(2, 'MySQL Fundamentals',  'Tables, keys, joins, and basic queries.',          1, 'published'),
(3, 'Web Security Basics', 'Still being written. Learners must not see this.', 2, 'draft');

INSERT INTO `lessons` (`id`, `course_id`, `title`, `video_link`, `lesson_order`) VALUES
(1, 1, 'Setting up XAMPP',        'https://www.youtube.com/watch?v=sample-php-01', 1),
(2, 1, 'Variables and Data Types','https://www.youtube.com/watch?v=sample-php-02', 2),
(3, 1, 'Handling Forms',          'https://www.youtube.com/watch?v=sample-php-03', 3),
(4, 2, 'What Is a Database?',     'https://www.youtube.com/watch?v=sample-sql-01', 1),
(5, 2, 'Creating Tables',         'https://www.youtube.com/watch?v=sample-sql-02', 2),
(6, 3, 'Password Hashing',        'https://www.youtube.com/watch?v=sample-sec-01', 1);

INSERT INTO `enrollments` (`learner_id`, `course_id`) VALUES
(3, 1),   -- Ana  -> Intro to PHP
(3, 2),   -- Ana  -> MySQL Fundamentals
(4, 1);   -- Ben  -> Intro to PHP

-- Ana: finished PHP lesson 1 and 2, started 3  -> 66.67% of Intro to PHP
-- Ben: finished lesson 1 only                  -> 33.33% of Intro to PHP
INSERT INTO `progress_records` (`learner_id`, `lesson_id`, `status`) VALUES
(3, 1, 'completed'),
(3, 2, 'completed'),
(3, 3, 'in_progress'),
(4, 1, 'completed'),
(4, 2, 'not_started');

-- =====================================================================
-- RULE TESTS: run these ONE AT A TIME in the phpMyAdmin SQL tab,
-- AFTER the import. They are commented out so the import stays clean.
-- Remove the leading "-- " to try one.
-- =====================================================================

-- ---- SHOULD PASS ----------------------------------------------------
-- PASS 1: new lesson in the next free position of course 1
-- INSERT INTO lessons (course_id, title, video_link, lesson_order)
-- VALUES (1, 'Sessions and Login', 'https://www.youtube.com/watch?v=sample-php-04', 4);

-- PASS 2: Carla enrolls herself in a published course
-- INSERT INTO enrollments (learner_id, course_id) VALUES (5, 1);

-- PASS 3: Ben marks lesson 2 as completed (updates his own record)
-- UPDATE progress_records SET status = 'completed' WHERE learner_id = 4 AND lesson_id = 2;

-- ---- SHOULD FAIL (each one must show an error) -----------------------
-- FAIL 1: two lessons in the same position of the same course
--         (duplicate lesson_order 2 in course 1 -> UNIQUE violation)
-- INSERT INTO lessons (course_id, title, video_link, lesson_order)
-- VALUES (1, 'Duplicate Position', 'https://example.com/x', 2);

-- FAIL 2: Ana already has a progress row for lesson 1
--         (forged/duplicate completion record -> UNIQUE violation)
-- INSERT INTO progress_records (learner_id, lesson_id, status) VALUES (3, 1, 'completed');

-- FAIL 3: invalid status value (not in the ENUM)
-- INSERT INTO progress_records (learner_id, lesson_id, status) VALUES (5, 1, 'finished');

-- FAIL 4: progress for a learner that does not exist (FK violation)
-- INSERT INTO progress_records (learner_id, lesson_id, status) VALUES (999, 1, 'completed');

-- FAIL 5: Ana enrolling in the same course twice (UNIQUE violation)
-- INSERT INTO enrollments (learner_id, course_id) VALUES (3, 1);

-- FAIL 6: registering with an email that is already taken
-- INSERT INTO users (full_name, email, password_hash, role)
-- VALUES ('Fake Ana', 'ana.learner@tcc.edu.ph', 'x', 'learner');

-- FAIL 7: lesson_order of 0 (CHECK constraint, MySQL 8.0.16+/MariaDB 10.2+)
-- INSERT INTO lessons (course_id, title, video_link, lesson_order)
-- VALUES (2, 'Bad Order', 'https://example.com/y', 0);

-- =====================================================================
-- USEFUL QUERIES FOR YOUR PHP (completion % per learner per course)
-- =====================================================================
-- SELECT u.full_name, c.title,
--        SUM(p.status = 'completed') AS done,
--        COUNT(l.id) AS total,
--        ROUND(100 * SUM(p.status = 'completed') / COUNT(l.id), 2) AS percent
-- FROM enrollments e
-- JOIN users   u ON u.id = e.learner_id
-- JOIN courses c ON c.id = e.course_id
-- JOIN lessons l ON l.course_id = c.id
-- LEFT JOIN progress_records p ON p.lesson_id = l.id AND p.learner_id = u.id
-- GROUP BY u.id, c.id;

-- NOTE: These rules cannot be enforced by MySQL alone and must be
-- checked in PHP, as your README says:
--   * users.role of courses.instructor_id must be 'instructor'
--   * an instructor may only edit/delete courses where instructor_id = their own id
--   * a lesson can only be completed if the previous lesson (lesson_order - 1)
--     is already 'completed' for that learner (sequential unlocking)
--   * learners can only enroll in courses with status = 'published'
--   * certificate only when completed lessons = total lessons
