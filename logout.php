<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    $sessName = session_name();
    if (is_string($sessName) && $sessName !== '') {
        setcookie(
            $sessName,
            '',
            time() - 42000,
            (string) ($params['path'] ?? '/'),
            (string) ($params['domain'] ?? ''),
            (bool) ($params['secure'] ?? false),
            (bool) ($params['httponly'] ?? true)
        );
    }
}
session_destroy();
redirect_to('login.php');
