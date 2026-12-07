<?php
require __DIR__ . '/_auth.php';
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') json_out(['user' => require_login()]);

if ($method === 'DELETE') {
    $_SESSION = [];
    session_destroy();
    json_out(['ok' => true]);
}

if ($method === 'POST') {
    $in = json_in();
    $email = input_text($in, 'email', 150);
    $password = (string)($in['password'] ?? '');
    $s = db()->prepare('SELECT id, full_name, email, password_hash, role FROM users WHERE email = ?');
    $s->execute([$email]);
    $u = $s->fetch();
    if (!$u || !password_verify($password, $u['password_hash'])) {
        json_out(['error' => 'Incorrect email or password'], 401);
    }
    session_regenerate_id(true);
    unset($u['password_hash']);
    $u['id'] = (int)$u['id'];
    $_SESSION = ['user' => $u];
    json_out(['user' => $u]);
}

json_out(['error' => 'Method not allowed'], 405);
