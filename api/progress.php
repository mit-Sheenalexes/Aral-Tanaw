<?php
require __DIR__ . '/_rules.php';
$user=require_login();
$method=$_SERVER['REQUEST_METHOD'];
$id=(int)($_GET['id']??0);

switch($method){
case 'GET':
    if($user['role']==='instructor'){
        $s=db()->prepare('SELECT pr.*,u.full_name,l.title AS lesson_title,l.course_id
          FROM progress_records pr JOIN users u ON u.id=pr.learner_id
          JOIN lessons l ON l.id=pr.lesson_id JOIN courses c ON c.id=l.course_id
          WHERE c.instructor_id=? ORDER BY pr.updated_at DESC');
        $s->execute([$user['id']]);
    }else{
        $s=db()->prepare('SELECT pr.*,l.title AS lesson_title,l.course_id,l.lesson_order
          FROM progress_records pr JOIN lessons l ON l.id=pr.lesson_id WHERE pr.learner_id=? ORDER BY l.course_id,l.lesson_order');
        $s->execute([$user['id']]);
    }
    json_out($s->fetchAll());
case 'POST':
    $u=require_role('learner');
    $in=json_in();$lessonId=(int)($in['lesson_id']??0);
    $status=$in['status']??'in_progress';
    if(!$lessonId||!in_array($status,['not_started','in_progress','completed'],true))json_out(['error'=>'Valid lesson_id and status are required'],422);
    $q=db()->prepare('SELECT course_id FROM lessons WHERE id=?');$q->execute([$lessonId]);$lesson=$q->fetch();
    if(!$lesson)json_out(['error'=>'Lesson not found'],404);
    learner_enrolled((int)$u['id'],(int)$lesson['course_id']);
    if($status==='completed')check_lesson_order((int)$u['id'],$lessonId);
    try{
        db()->prepare('INSERT INTO progress_records(learner_id,lesson_id,status) VALUES(?,?,?)')->execute([$u['id'],$lessonId,$status]);
    }catch(PDOException $e){
        if($e->getCode()==='23000')json_out(['error'=>'Progress record already exists; use PUT to update it'],409);
        throw $e;
    }
    json_out(['id'=>(int)db()->lastInsertId()],201);
case 'PUT':
    $u=require_role('learner');
    $in=json_in();$status=$in['status']??'';
    if(!in_array($status,['not_started','in_progress','completed'],true))json_out(['error'=>'Invalid progress status'],422);
    $lessonId=(int)($_GET['lesson_id']??0);
    if($lessonId){
        if($status==='not_started')json_out(['error'=>'You cannot reset a lesson'],422);
        $lessonQuery=db()->prepare('SELECT course_id FROM lessons WHERE id=?');
        $lessonQuery->execute([$lessonId]);
        $lesson=$lessonQuery->fetch();
        if(!$lesson)json_out(['error'=>'Lesson not found'],404);
        learner_enrolled((int)$u['id'],(int)$lesson['course_id']);
        check_lesson_order((int)$u['id'],$lessonId);
        $recordQuery=db()->prepare('SELECT id,status FROM progress_records WHERE learner_id=? AND lesson_id=?');
        $recordQuery->execute([$u['id'],$lessonId]);
        $record=$recordQuery->fetch();
        if($record&&$record['status']==='completed')json_out(['error'=>'This lesson is already completed'],409);
        if($record&&$record['status']===$status)json_out(['ok'=>true,'status'=>$status]);
        if($record){
            db()->prepare('UPDATE progress_records SET status=? WHERE id=?')->execute([$status,$record['id']]);
        }else{
            db()->prepare('INSERT INTO progress_records(learner_id,lesson_id,status) VALUES(?,?,?)')->execute([$u['id'],$lessonId,$status]);
        }
        json_out(['ok'=>true,'status'=>$status]);
    }
    if(!$id)json_out(['error'=>'Missing id'],400);
    $s=db()->prepare('SELECT pr.lesson_id,l.course_id FROM progress_records pr JOIN lessons l ON l.id=pr.lesson_id WHERE pr.id=? AND pr.learner_id=?');
    $s->execute([$id,$u['id']]);$row=$s->fetch();
    if(!$row)json_out(['error'=>'Progress record not found'],404);
    if($status==='completed')check_lesson_order((int)$u['id'],(int)$row['lesson_id']);
    db()->prepare('UPDATE progress_records SET status=? WHERE id=?')->execute([$status,$id]);
    json_out(['ok'=>true]);
case 'DELETE':
    $u=require_role('learner');
    if(!$id)json_out(['error'=>'Missing id'],400);
    $s=db()->prepare('DELETE FROM progress_records WHERE id=? AND learner_id=?');
    $s->execute([$id,$u['id']]);
    if(!$s->rowCount())json_out(['error'=>'Progress record not found'],404);
    json_out(['ok'=>true]);
default:json_out(['error'=>'Method not allowed'],405);
}
