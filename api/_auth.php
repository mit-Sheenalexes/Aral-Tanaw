<?php
require_once __DIR__ . '/_db.php';

session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'path' => '/']);
if (session_status() !== PHP_SESSION_ACTIVE) session_start();

function current_user(): ?array { return $_SESSION['user'] ?? null; }
function require_login(): array {
    $u = current_user();
    if (!$u) json_out(['error' => 'Please log in first'], 401);
    return $u;
}
function require_role(string $role): array {
    $u = require_login();
    if ($u['role'] !== $role) json_out(['error' => 'Not allowed'], 403);
    return $u;
}
function input_text(array $in, string $key, int $max, bool $required = true): string {
    $v = trim((string)($in[$key] ?? ''));
    if ($required && $v === '') json_out(['error' => "$key is required"], 422);
    if (mb_strlen($v) > $max) json_out(['error' => "$key is too long"], 422);
    return $v;
}
