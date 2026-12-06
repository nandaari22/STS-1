<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    if (!headers_sent()) {
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
    }
    session_start();
}

if (!defined('BASEPATH')) {
    define('BASEPATH', dirname(__DIR__) . DIRECTORY_SEPARATOR);
}

require_once __DIR__ . '/../config/database.php';

function current_role(): ?string
{
    return $_SESSION['user_role'] ?? null; // 'admin', 'guru', 'siswa'
}

function current_student_id(): ?int
{
    return isset($_SESSION['student_id']) ? (int) $_SESSION['student_id'] : null;
}

function require_login(): void
{
    if (!current_role()) {
        redirect_to('login.php');
    }
}

function require_admin(): void
{
    require_login();
    if (current_role() !== 'admin') {
        set_flash('error', 'Akses ditolak: Menu atau aksi penghapusan data hanya dapat dilakukan oleh Administrator (Kontrol Penuh). Akun Guru hanya dapat menambah dan mengedit data.');
        redirect_to('dashboard.php');
    }
}

function require_teacher(): void
{
    require_login();
    $role = current_role();
    if ($role !== 'admin' && $role !== 'guru') {
        set_flash('error', 'Menu tersebut hanya dapat diakses oleh Admin atau Guru.');
        redirect_to('dashboard.php');
    }
}
