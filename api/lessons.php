<?php
require __DIR__ . '/_rules.php';
$user = require_login();
$method = $_SERVER['REQUEST_METHOD'];
$id = (int)($_GET['id'] ?? 0);

function lesson_fields(): array {
    $in = json_in();
    $courseId = (int)($in['course_id'] ?? 0);
    $title = input_text($in,'title',150);
    $video = input_text($in,'video_link',500);
    $order = (int)($in['lesson_order'] ?? 0);
    if ($courseId < 1 || $order < 1) json_out(['error'=>'Valid course_id and lesson_order are required'],422);
    if (!filter_var($video,FILTER_VALIDATE_URL)) json_out(['error'=>'video_link must be a valid URL'],422);
    return [$courseId,$title,$video,$order];
}
function instructor_owns_course(int $courseId, int $instructorId): void {
    $s=db()->prepare('SELECT id FROM courses WHERE id=? AND instructor_id=?');
    $s->execute([$courseId,$instructorId]);
    if (!$s->fetch()) json_out(['error'=>'Course not found or not yours'],403);
}
switch($method) {
case 'GET':
    $courseId=(int)($_GET['course_id']??0);
    if(!$courseId)json_out(['error'=>'course_id is required'],422);
    $courseQuery=db()->prepare('SELECT id,instructor_id,status FROM courses WHERE id=?');
    $courseQuery->execute([$courseId]);
    $course=$courseQuery->fetch();
    if(!$course)json_out(['error'=>'Course not found'],404);

    if ($user['role']==='instructor') {
        if((int)$course['instructor_id']!==(int)$user['id'])json_out(['error'=>'Course not found'],404);
        $s=db()->prepare('SELECT id,course_id,title,video_link,lesson_order FROM lessons WHERE course_id=? ORDER BY lesson_order');
        $s->execute([$courseId]);
        $items=$s->fetchAll();
        foreach($items as &$lesson){
            $lesson['id']=(int)$lesson['id'];
            $lesson['course_id']=(int)$lesson['course_id'];
            $lesson['lesson_order']=(int)$lesson['lesson_order'];
        }
        unset($lesson);
        json_out(['items'=>$items]);
    }
    if($course['status']!=='published')json_out(['error'=>'Course not found'],404);
    $enrollment=db()->prepare('SELECT id FROM enrollments WHERE learner_id=? AND course_id=?');
    $enrollment->execute([$user['id'],$courseId]);
    $enrolled=(bool)$enrollment->fetch();
    $s=db()->prepare('SELECT l.id,l.course_id,l.title,l.video_link,l.lesson_order,pr.status AS progress_status
        FROM lessons l
        LEFT JOIN progress_records pr ON pr.lesson_id=l.id AND pr.learner_id=?
        WHERE l.course_id=? ORDER BY l.lesson_order');
    $s->execute([$user['id'],$courseId]);
    $items=$s->fetchAll();
    $blocked=false;
    foreach($items as &$lesson){
        $lesson['id']=(int)$lesson['id'];
        $lesson['course_id']=(int)$lesson['course_id'];
        $lesson['lesson_order']=(int)$lesson['lesson_order'];
        $lesson['status']=$lesson['progress_status']??'not_started';
        unset($lesson['progress_status']);
        $lesson['locked']=!$enrolled||$blocked;
        if($lesson['status']!=='completed')$blocked=true;
        if($lesson['locked'])unset($lesson['video_link']);
    }
    unset($lesson);
    json_out(['items'=>$items]);
case 'POST':
    $u=require_role('instructor');
    [$courseId,$title,$video,$order]=lesson_fields();
    instructor_owns_course($courseId,$u['id']);
    try {
        $s=db()->prepare('INSERT INTO lessons(course_id,title,video_link,lesson_order) VALUES(?,?,?,?)');
        $s->execute([$courseId,$title,$video,$order]);
    } catch(PDOException $e) {
        if($e->getCode()==='23000') json_out(['error'=>'That lesson order is already used in this course'],409);
        throw $e;
    }
    json_out(['id'=>(int)db()->lastInsertId()],201);
case 'PUT':
    $u=require_role('instructor');
    if(!$id)json_out(['error'=>'Missing id'],400);
    [$courseId,$title,$video,$order]=lesson_fields();
    instructor_owns_course($courseId,$u['id']);
    $s=db()->prepare('SELECT id FROM lessons WHERE id=? AND course_id=?');$s->execute([$id,$courseId]);
    if(!$s->fetch())json_out(['error'=>'Lesson not found'],404);
    try {
        db()->prepare('UPDATE lessons SET title=?,video_link=?,lesson_order=? WHERE id=?')->execute([$title,$video,$order,$id]);
    } catch(PDOException $e) {
        if($e->getCode()==='23000')json_out(['error'=>'That lesson order is already used'],409);
        throw $e;
    }
    json_out(['ok'=>true]);
case 'DELETE':
    $u=require_role('instructor');
    if(!$id)json_out(['error'=>'Missing id'],400);
    $s=db()->prepare('SELECT l.course_id FROM lessons l JOIN courses c ON c.id=l.course_id WHERE l.id=? AND c.instructor_id=?');
    $s->execute([$id,$u['id']]);
    if(!$s->fetch())json_out(['error'=>'Lesson not found or not yours'],404);
    db()->prepare('DELETE FROM lessons WHERE id=?')->execute([$id]);
    json_out(['ok'=>true]);
default:json_out(['error'=>'Method not allowed'],405);
}
