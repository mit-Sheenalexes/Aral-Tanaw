<?php
require_once __DIR__ . '/_auth.php';

// Only learners can enroll in published courses.
function published_course(int $courseId): array {
    $s = db()->prepare("SELECT id, title FROM courses WHERE id = ? AND status = 'published'");
    $s->execute([$courseId]);
    $c = $s->fetch();
    if (!$c) json_out(['error' => 'Course not found or not published'], 409);
    return $c;
}

// Learners may only access lessons belonging to a course they enrolled in.
function learner_enrolled(int $learnerId, int $courseId): void {
    $s = db()->prepare('SELECT id FROM enrollments WHERE learner_id = ? AND course_id = ?');
    $s->execute([$learnerId, $courseId]);
    if (!$s->fetch()) json_out(['error' => 'You are not enrolled in this course'], 403);
}

// A lesson can be completed only after the previous lesson is completed.
function check_lesson_order(int $learnerId, int $lessonId): void {
    $s = db()->prepare(
        "SELECT l.course_id, l.lesson_order
         FROM lessons l WHERE l.id = ?"
    );
    $s->execute([$lessonId]);
    $lesson = $s->fetch();
    if (!$lesson) json_out(['error' => 'Lesson not found'], 404);
    if ((int)$lesson['lesson_order'] <= 1) return;

    $p = db()->prepare(
        "SELECT pr.status
         FROM lessons prev
         LEFT JOIN progress_records pr
           ON pr.lesson_id = prev.id AND pr.learner_id = ?
         WHERE prev.course_id = ? AND prev.lesson_order = ?"
    );
    $p->execute([$learnerId, $lesson['course_id'], (int)$lesson['lesson_order'] - 1]);
    $previous = $p->fetch();
    if (!$previous || $previous['status'] !== 'completed') {
        json_out(['error' => 'Complete the previous lesson first'], 409);
    }
}
