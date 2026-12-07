<?php
require __DIR__ . '/_rules.php';
$u=require_role('learner');
$courseId=(int)($_GET['course_id']??0);
if(!$courseId)json_out(['error'=>'course_id is required'],400);
learner_enrolled((int)$u['id'],$courseId);
$s=db()->prepare(
 "SELECT c.title AS course_title, i.full_name AS instructor_name,
   COUNT(l.id) AS lessons,
   SUM(CASE WHEN pr.status='completed' THEN 1 ELSE 0 END) AS completed_lessons,
   MAX(CASE WHEN pr.status='completed' THEN pr.updated_at END) AS completed_at
  FROM courses c JOIN users i ON i.id=c.instructor_id
  JOIN lessons l ON l.course_id=c.id
  LEFT JOIN progress_records pr ON pr.lesson_id=l.id AND pr.learner_id=?
  WHERE c.id=? AND c.status='published'
  GROUP BY c.id,c.title,i.full_name"
);
$s->execute([$u['id'],$courseId]);$r=$s->fetch();
if(!$r)json_out(['error'=>'Course has no lessons or is unavailable'],409);
$r['lessons']=(int)$r['lessons'];
$r['completed_lessons']=(int)$r['completed_lessons'];
if(!$r['lessons']||$r['completed_lessons']<$r['lessons']){
    json_out(['error'=>'Complete all lessons to receive a certificate'],403);
}
json_out([
    'learner_name'=>$u['full_name'],
    'course_title'=>$r['course_title'],
    'instructor_name'=>$r['instructor_name'],
    'lessons'=>$r['lessons'],
    'completed_at'=>$r['completed_at'],
    'code'=>'ARAL-'.str_pad((string)$courseId,3,'0',STR_PAD_LEFT)
        .'-'.str_pad((string)$u['id'],3,'0',STR_PAD_LEFT)
        .'-'.$r['lessons'].$r['completed_lessons'],
]);
