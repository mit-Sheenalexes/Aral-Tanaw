<?php
require __DIR__ . '/_rules.php';
$user=require_login();
$method=$_SERVER['REQUEST_METHOD'];
$id=(int)($_GET['id']??0);
switch($method){
case 'GET':
    if($user['role']==='instructor'){
        $s=db()->prepare('SELECT e.id,e.learner_id,e.course_id,e.enrolled_at,u.full_name,u.email,c.title
          FROM enrollments e JOIN users u ON u.id=e.learner_id JOIN courses c ON c.id=e.course_id
          WHERE c.instructor_id=? ORDER BY e.enrolled_at DESC');
        $s->execute([$user['id']]);
    }else{
        $s=db()->prepare('SELECT e.*,c.title,c.description FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE e.learner_id=? ORDER BY e.enrolled_at DESC');
        $s->execute([$user['id']]);
    }
    json_out($s->fetchAll());
case 'POST':
    $u=require_role('learner');
    $in=json_in();$courseId=(int)($in['course_id']??0);
    if(!$courseId)json_out(['error'=>'course_id is required'],422);
    published_course($courseId);
    try{
        db()->prepare('INSERT INTO enrollments(learner_id,course_id) VALUES(?,?)')->execute([$u['id'],$courseId]);
    }catch(PDOException $e){
        if($e->getCode()==='23000')json_out(['error'=>'You are already enrolled in this course'],409);
        throw $e;
    }
    json_out(['id'=>(int)db()->lastInsertId()],201);
case 'DELETE':
    $u=require_role('learner');
    if(!$id)json_out(['error'=>'Missing id'],400);
    $s=db()->prepare('DELETE FROM enrollments WHERE id=? AND learner_id=?');
    $s->execute([$id,$u['id']]);
    if(!$s->rowCount())json_out(['error'=>'Enrollment not found'],404);
    json_out(['ok'=>true]);
default:json_out(['error'=>'Method not allowed'],405);
}
