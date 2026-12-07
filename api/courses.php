<?php
require __DIR__ . '/_rules.php';
$user = require_login();
$method = $_SERVER['REQUEST_METHOD'];
$id = (int)($_GET['id'] ?? 0);

function course_fields(): array {
    $in = json_in();
    $title = input_text($in, 'title', 150);
    $description = input_text($in, 'description', 5000, false);
    $status = $in['status'] ?? 'draft';
    if (!in_array($status, ['draft', 'published'], true)) json_out(['error' => 'Invalid course status'], 422);
    return [$title, $description, $status];
}
function own_course(int $id, int $instructorId): void {
    $s = db()->prepare('SELECT id FROM courses WHERE id = ? AND instructor_id = ?');
    $s->execute([$id, $instructorId]);
    if (!$s->fetch()) json_out(['error' => 'Course not found or not yours'], 404);
}
function course_row(array $course, array $user): array {
    $course['id'] = (int)$course['id'];
    $course['lesson_count'] = (int)$course['lesson_count'];
    if ($user['role'] === 'instructor') {
        $course['learner_count'] = (int)$course['learner_count'];
        $course['avg_percent'] = (int)$course['avg_percent'];
    } else {
        $course['enrolled'] = (bool)$course['enrolled'];
        $course['done'] = (int)$course['done'];
        $course['total'] = $course['lesson_count'];
        $course['percent'] = $course['total'] ? (int)round(100 * $course['done'] / $course['total']) : 0;
    }
    return $course;
}
switch ($method) {
case 'GET':
    $where = [];
    $whereParams = [];
    if ($user['role'] === 'instructor') {
        $where[] = 'c.instructor_id = ?';
        $whereParams[] = $user['id'];
    } else {
        $where[] = "c.status = 'published'";
    }
    if (!$id) {
        if ($user['role'] === 'instructor' && in_array($_GET['status'] ?? '', ['draft', 'published'], true)) {
            $where[] = 'c.status = ?';
            $whereParams[] = $_GET['status'];
        }
        $q = trim((string)($_GET['q'] ?? ''));
        if ($q !== '') {
            $where[] = '(c.title LIKE ? OR c.description LIKE ?)';
            $whereParams[] = '%' . $q . '%';
            $whereParams[] = '%' . $q . '%';
        }
        if ($user['role'] === 'learner' && ($_GET['scope'] ?? '') === 'mine') {
            $where[] = 'EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.learner_id = ?)';
            $whereParams[] = $user['id'];
        }
    } else {
        $where[] = 'c.id = ?';
        $whereParams[] = $id;
    }

    $select = 'SELECT c.id, c.title, c.description, c.instructor_id, c.status, c.created_at,
                      i.full_name AS instructor_name,
                      (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count';
    $selectParams = [];
    if ($user['role'] === 'instructor') {
        $select .= ', (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS learner_count,
                    (SELECT COALESCE(ROUND(AVG(
                        (SELECT COUNT(*) FROM progress_records pr
                         JOIN lessons pl ON pl.id = pr.lesson_id
                         WHERE pl.course_id = c.id AND pr.learner_id = e.learner_id AND pr.status = \'completed\')
                        * 100.0 / NULLIF((SELECT COUNT(*) FROM lessons tl WHERE tl.course_id = c.id), 0)
                    )), 0) FROM enrollments e WHERE e.course_id = c.id) AS avg_percent';
    } else {
        $select .= ', EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id AND e.learner_id = ?) AS enrolled,
                    (SELECT COUNT(*) FROM progress_records pr
                     JOIN lessons l ON l.id = pr.lesson_id
                     WHERE l.course_id = c.id AND pr.learner_id = ? AND pr.status = \'completed\') AS done';
        $selectParams = [$user['id'], $user['id']];
    }
    $fromWhere = ' FROM courses c JOIN users i ON i.id = c.instructor_id WHERE ' . implode(' AND ', $where);

    if ($id) {
        $s = db()->prepare($select . $fromWhere . ' LIMIT 1');
        $s->execute(array_merge($selectParams, $whereParams));
        $course = $s->fetch();
        if (!$course) json_out(['error' => 'Course not found'], 404);
        json_out(course_row($course, $user));
    }

    $count = db()->prepare('SELECT COUNT(*) FROM courses c WHERE ' . implode(' AND ', $where));
    $count->execute($whereParams);
    $total = (int)$count->fetchColumn();
    $page = max(1, (int)($_GET['page'] ?? 1));
    $perPage = (int)($_GET['per_page'] ?? 12);
    $perPage = max(1, min(200, $perPage));
    $offset = ($page - 1) * $perPage;
    $s = db()->prepare($select . $fromWhere . " ORDER BY c.id DESC LIMIT $perPage OFFSET $offset");
    $s->execute(array_merge($selectParams, $whereParams));
    $items = array_map(fn($course) => course_row($course, $user), $s->fetchAll());
    json_out(['items' => $items, 'total' => $total, 'page' => $page, 'per_page' => $perPage]);
case 'POST':
    $u = require_role('instructor');
    [$title,$description,$status] = course_fields();
    $s = db()->prepare('INSERT INTO courses (title,description,instructor_id,status) VALUES (?,?,?,?)');
    $s->execute([$title,$description,$u['id'],$status]);
    json_out(['id'=>(int)db()->lastInsertId()],201);
case 'PUT':
    $u = require_role('instructor');
    if (!$id) json_out(['error'=>'Missing id'],400);
    own_course($id,$u['id']);
    [$title,$description,$status] = course_fields();
    db()->prepare('UPDATE courses SET title=?,description=?,status=? WHERE id=?')->execute([$title,$description,$status,$id]);
    json_out(['ok'=>true]);
case 'DELETE':
    $u = require_role('instructor');
    if (!$id) json_out(['error'=>'Missing id'],400);
    own_course($id,$u['id']);
    db()->prepare('DELETE FROM courses WHERE id=?')->execute([$id]);
    json_out(['ok'=>true]);
default: json_out(['error'=>'Method not allowed'],405);
}
