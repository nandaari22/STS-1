<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';

if (current_role()) {
    redirect_to('dashboard.php');
}

redirect_to('login.php');
