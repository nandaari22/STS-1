<?php

declare(strict_types=1);

/**
 * Konfigurasi & Koneksi Database MySQL / MariaDB SiSTS SMP (PHP 8.0 – 8.4 — Localhost & Hosting Internet)
 */

defined('BASEPATH') OR exit('No direct script access allowed');

$active_group = 'default';
$query_builder = TRUE;

$db['default'] = array(
    'dsn'          => '',
    'hostname'     => 'localhost',
    'port'         => 3306,
    'username'     => 'root',
    'password'     => '',
    'database'     => 'STS',
    'dbdriver'     => 'mysqli',
    'db_driver'    => 'mysql', // 'auto' | 'mysql' | 'json'
    'dbprefix'     => '',
    'pconnect'     => FALSE,
    'db_debug'     => (defined('ENVIRONMENT') ? ENVIRONMENT !== 'production' : TRUE),
    'cache_on'     => FALSE,
    'cachedir'     => '',
    'char_set'     => 'utf8mb4',
    'dbcollat'     => 'utf8mb4_unicode_ci',
    'swap_pre'     => '',
    'encrypt'      => FALSE,
    'compress'     => FALSE,
    'stricton'     => FALSE,
    'failover'     => array(),
    'save_queries' => TRUE,
);

$cfg = $db[$active_group];

function dbParam(string $envKey, string $fallback): string
{
    if (function_exists('resolveAppParam')) {
        $val = resolveAppParam($envKey, '');
        if ($val !== '') {
            return $val;
        }
    }
    $envVal = getenv($envKey);
    if ($envVal !== false && $envVal !== '') {
        return (string) $envVal;
    }
    if (isset($_ENV[$envKey]) && (string) $_ENV[$envKey] !== '') {
        return (string) $_ENV[$envKey];
    }
    if (isset($_SERVER[$envKey]) && (string) $_SERVER[$envKey] !== '') {
        return (string) $_SERVER[$envKey];
    }
    return $fallback;
}

function dbParamAny(array $envKeys, string $fallback): string
{
    foreach ($envKeys as $envKey) {
        $val = dbParam((string) $envKey, '');
        if ($val !== '') {
            return $val;
        }
    }
    return $fallback;
}

if (!defined('DB_DRIVER')) {
    $rawDriver = strtolower(trim(dbParam('DB_DRIVER', (string) ($cfg['db_driver'] ?? 'auto'))));
    if (in_array($rawDriver, ['json', 'local-json', 'standalone'], true)) {
        define('DB_DRIVER', 'json');
    } elseif (in_array($rawDriver, ['mysql', 'mysqli', 'pdo_mysql'], true)) {
        define('DB_DRIVER', 'mysql');
    } else {
        define('DB_DRIVER', 'auto');
    }
}

if (!function_exists('str_starts_with')) {
    function str_starts_with(string $haystack, string $needle): bool
    {
        return $needle === '' || strncmp($haystack, $needle, strlen($needle)) === 0;
    }
}

if (!function_exists('str_contains')) {
    function str_contains(string $haystack, string $needle): bool
    {
        return $needle === '' || strpos($haystack, $needle) !== false;
    }
}

function parseMysqlHostPort(string $rawHost, int $defaultPort): array
{
    $trimmed = trim($rawHost);
    if ($trimmed === '') {
        return ['localhost', $defaultPort];
    }
    if (str_starts_with($trimmed, '/')) {
        return [$trimmed, $defaultPort];
    }
    if (preg_match('/^\[([^\]]+)\](?::(\d+))?$/', $trimmed, $m) === 1) {
        $parsedPort = isset($m[2]) ? (int) $m[2] : $defaultPort;
        return [$m[1], $parsedPort > 0 ? $parsedPort : $defaultPort];
    }
    $colonCount = substr_count($trimmed, ':');
    if ($colonCount === 1) {
        [$h, $p] = explode(':', $trimmed, 2);
        $portNum = (int) trim($p);
        if (trim($h) !== '' && $portNum > 0 && $portNum <= 65535) {
            return [trim($h), $portNum];
        }
    }
    return [$trimmed, $defaultPort];
}

$rawDatabaseUrl = trim(dbParamAny(['DATABASE_URL', 'MYSQL_URL'], ''));
$parsedMysqlUri = null;
if ($rawDatabaseUrl !== '' && preg_match('#^mysql2?://#i', $rawDatabaseUrl) === 1) {
    $uriParts = @parse_url($rawDatabaseUrl);
    if (is_array($uriParts) && !empty($uriParts['host'])) {
        $uriQuery = [];
        if (!empty($uriParts['query'])) {
            parse_str((string) $uriParts['query'], $uriQuery);
        }
        $uriSsl = (string) ($uriQuery['ssl-mode'] ?? $uriQuery['sslmode'] ?? $uriQuery['ssl'] ?? '');
        $parsedMysqlUri = [
            'host' => (string) $uriParts['host'],
            'port' => isset($uriParts['port']) ? (int) $uriParts['port'] : 3306,
            'database' => ltrim((string) ($uriParts['path'] ?? ''), '/') ?: 'STS',
            'user' => isset($uriParts['user']) ? rawurldecode((string) $uriParts['user']) : 'root',
            'password' => isset($uriParts['pass']) ? rawurldecode((string) $uriParts['pass']) : '',
            'ssl' => strtolower(trim($uriSsl)),
        ];
    }
}

$rawDbHost = trim(dbParamAny(['DB_HOST', 'MYSQL_HOST'], $parsedMysqlUri['host'] ?? (string) ($cfg['hostname'] ?? 'localhost')));
$cfgPort = $parsedMysqlUri ? (int) $parsedMysqlUri['port'] : (int) ($cfg['port'] ?? 3306);
[$parsedHost, $parsedPort] = parseMysqlHostPort($rawDbHost, $cfgPort > 0 ? $cfgPort : 3306);

if (!defined('DB_HOST')) {
    define('DB_HOST', $parsedHost !== '' ? $parsedHost : 'localhost');
}
if (!defined('DB_PORT')) {
    $envPort = (int) dbParamAny(['DB_PORT', 'MYSQL_PORT'], '0');
    define('DB_PORT', $envPort > 0 ? $envPort : $parsedPort);
}
if (!defined('DB_NAME')) {
    $nameVal = trim(dbParamAny(['DB_NAME', 'DB_DATABASE', 'MYSQL_DATABASE'], $parsedMysqlUri['database'] ?? (string) ($cfg['database'] ?? 'STS')));
    define('DB_NAME', $nameVal !== '' ? $nameVal : 'STS');
}
if (!defined('DB_USER')) {
    $userVal = trim(dbParamAny(['DB_USER', 'DB_USERNAME', 'MYSQL_USER'], $parsedMysqlUri['user'] ?? (string) ($cfg['username'] ?? 'root')));
    define('DB_USER', $userVal !== '' ? $userVal : 'root');
}
if (!defined('DB_PASS')) {
    $fallbackPass = $parsedMysqlUri !== null ? $parsedMysqlUri['password'] : (string) ($cfg['password'] ?? '');
    $passVal = dbParamAny(['DB_PASS', 'DB_PASSWORD', 'MYSQL_PASSWORD'], $fallbackPass);
    define('DB_PASS', $passVal);
}
if (!defined('DB_SSL')) {
    $sslDefault = $parsedMysqlUri && $parsedMysqlUri['ssl'] !== ''
        ? $parsedMysqlUri['ssl']
        : (!empty($cfg['encrypt']) ? 'true' : '');
    define('DB_SSL', strtolower(trim(dbParam('DB_SSL', $sslDefault))));
}
if (!defined('DB_SSL_CA')) {
    define('DB_SSL_CA', trim(dbParam('DB_SSL_CA', '')));
}
if (!defined('DB_PERSISTENT')) {
    define('DB_PERSISTENT', !empty($cfg['pconnect']));
}

function connectMysqlPdo(?string $dbName): PDO
{
    if (!class_exists('PDO') || !extension_loaded('pdo_mysql')) {
        throw new RuntimeException('Ekstensi PHP pdo_mysql belum aktif di server hosting. Aktifkan pdo_mysql di cPanel > Select PHP Version.');
    }
    $isUnixSocket = str_starts_with(DB_HOST, '/');
    $isLocal = !$isUnixSocket && in_array(strtolower(DB_HOST), ['127.0.0.1', 'localhost', '::1', ''], true);
    $targets = [];
    if ($isUnixSocket) {
        $targets[] = ['socket' => DB_HOST];
    } elseif ($isLocal) {
        foreach (array_values(array_unique([DB_HOST ?: 'localhost', '127.0.0.1', 'localhost'])) as $h) {
            $targets[] = ['host' => $h];
        }
        $socketCandidates = [
            '/var/run/mysqld/mysqld.sock',
            '/run/mysqld/mysqld.sock',
            '/var/lib/mysql/mysql.sock',
            '/tmp/mysql.sock',
            '/opt/lampp/var/mysql/mysql.sock',
        ];
        foreach ($socketCandidates as $sock) {
            if (@file_exists($sock)) {
                $targets[] = ['socket' => $sock];
            }
        }
    } else {
        $targets[] = ['host' => DB_HOST];
    }
    $lastErr = null;

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
        PDO::ATTR_TIMEOUT            => 4,
        PDO::ATTR_PERSISTENT         => DB_PERSISTENT,
    ];

    if (defined('PDO::MYSQL_ATTR_INIT_COMMAND')) {
        $options[PDO::MYSQL_ATTR_INIT_COMMAND] = 'SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci';
    }

    $sslEnabled = in_array(DB_SSL, ['1', 'true', 'yes', 'require', 'verify', 'verify-full'], true) || DB_SSL_CA !== '';
    if ($sslEnabled) {
        if (DB_SSL_CA !== '' && defined('PDO::MYSQL_ATTR_SSL_CA')) {
            $options[PDO::MYSQL_ATTR_SSL_CA] = DB_SSL_CA;
        }
        if (defined('PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT')) {
            $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] =
                in_array(DB_SSL, ['verify', 'verify-full'], true) && DB_SSL_CA !== '';
        }
    }

    $maxAttemptsPerHost = $isLocal ? 1 : 2;

    foreach ($targets as $target) {
        for ($attempt = 1; $attempt <= $maxAttemptsPerHost; $attempt++) {
            try {
                $dbPart = ($dbName !== null && $dbName !== '') ? "dbname={$dbName};" : '';
                if (isset($target['socket'])) {
                    $dsn = sprintf('mysql:unix_socket=%s;%scharset=utf8mb4', $target['socket'], $dbPart);
                } else {
                    $dsn = sprintf('mysql:host=%s;port=%d;%scharset=utf8mb4', $target['host'], DB_PORT, $dbPart);
                }
                return new PDO($dsn, DB_USER, DB_PASS, $options);
            } catch (PDOException $e) {
                $lastErr = $e;
                $msg = $e->getMessage();
                $isNetworkRetryable =
                    str_contains($msg, '2002') ||
                    str_contains($msg, '2003') ||
                    str_contains($msg, '2006') ||
                    str_contains($msg, '2013') ||
                    in_array((string) $e->getCode(), ['2002', '2003', '2006', '2013'], true);

                if (!$isLocal && $attempt < $maxAttemptsPerHost && $isNetworkRetryable) {
                    usleep(150000);
                    continue;
                }
                if (!$isLocal) {
                    throw $e;
                }
            }
        }
    }

    throw $lastErr ?? new PDOException('Gagal terhubung ke MySQL.');
}

function get_pdo(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    try {
        $pdo = connectMysqlPdo(DB_NAME);
    } catch (Throwable $e) {
        http_response_code(500);
        echo '<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Koneksi Database Gagal</title></head>';
        echo '<body style="font-family:sans-serif;max-width:640px;margin:48px auto;padding:24px;border:1px solid #fecaca;background:#fef2f2;border-radius:12px;">';
        echo '<h2 style="color:#991b1b;margin-top:0;">Gagal Terhubung ke Database MySQL</h2>';
        echo '<p>Pastikan MySQL sudah berjalan, file <code>database.sql</code> sudah diimpor ke database <code>' . htmlspecialchars(DB_NAME, ENT_QUOTES, 'UTF-8') . '</code>, dan kredensial di <code>config/database.php</code> sudah sesuai.</p>';
        echo '<p style="font-size:13px;color:#7f1d1d;">Detail: ' . htmlspecialchars($e->getMessage(), ENT_QUOTES, 'UTF-8') . '</p>';
        echo '</body></html>';
        exit;
    }

    return $pdo;
}

function e(string|int|float|bool|null $value): string
{
    if ($value === null || is_bool($value)) {
        return '';
    }
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

function to_lower(?string $value): string
{
    $str = (string) ($value ?? '');
    return function_exists('mb_strtolower') ? mb_strtolower($str, 'UTF-8') : strtolower($str);
}

function json_safe(mixed $value): string
{
    $flags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
    if (defined('JSON_INVALID_UTF8_SUBSTITUTE')) {
        $flags |= JSON_INVALID_UTF8_SUBSTITUTE;
    }
    $encoded = json_encode($value, $flags);
    return is_string($encoded) ? $encoded : 'null';
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(): void
{
    $token = $_POST['csrf_token'] ?? '';
    $sessionToken = $_SESSION['csrf_token'] ?? '';
    if (!is_string($token) || !is_string($sessionToken) || $sessionToken === '' || !hash_equals($sessionToken, $token)) {
        http_response_code(403);
        exit('Token keamanan (CSRF) tidak valid. Silakan muat ulang halaman.');
    }
}

function set_flash(string $type, string $message): void
{
    $_SESSION['flash'] = ['type' => $type, 'message' => $message];
}

function get_flash(): ?array
{
    if (empty($_SESSION['flash'])) {
        return null;
    }
    $flash = $_SESSION['flash'];
    unset($_SESSION['flash']);
    return $flash;
}

function redirect_to(string $path): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_write_close();
    }
    header('Location: ' . $path);
    exit;
}

function default_kop_styles(): array
{
    return [
        'baris1' => ['bold' => true, 'italic' => false, 'fontSize' => 12],
        'baris2' => ['bold' => true, 'italic' => false, 'fontSize' => 20],
        'baris3' => ['bold' => false, 'italic' => false, 'fontSize' => 12],
        'baris4' => ['bold' => false, 'italic' => false, 'fontSize' => 11],
        'baris5' => ['bold' => false, 'italic' => false, 'fontSize' => 11],
        'baris6' => ['bold' => true, 'italic' => false, 'fontSize' => 15],
        'baris7' => ['bold' => false, 'italic' => false, 'fontSize' => 12],
    ];
}

function ensure_school_columns(PDO $pdo): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;

    try {
        $cols = [];
        foreach ($pdo->query('SHOW COLUMNS FROM sekolah')->fetchAll() as $col) {
            if (isset($col['Field'])) {
                $cols[(string) $col['Field']] = true;
            }
        }
        $alterMap = [
            'app_name' => "ALTER TABLE `sekolah` ADD COLUMN `app_name` varchar(100) DEFAULT 'SiSTS SMP'",
            'app_logo' => 'ALTER TABLE `sekolah` ADD COLUMN `app_logo` mediumtext',
            'logo_kiri' => 'ALTER TABLE `sekolah` ADD COLUMN `logo_kiri` mediumtext',
            'logo_kanan' => 'ALTER TABLE `sekolah` ADD COLUMN `logo_kanan` mediumtext',
            'kop_baris1' => "ALTER TABLE `sekolah` ADD COLUMN `kop_baris1` varchar(255) DEFAULT ''",
            'kop_baris2' => "ALTER TABLE `sekolah` ADD COLUMN `kop_baris2` varchar(255) DEFAULT ''",
            'kop_baris3' => "ALTER TABLE `sekolah` ADD COLUMN `kop_baris3` varchar(255) DEFAULT ''",
            'kop_baris4' => "ALTER TABLE `sekolah` ADD COLUMN `kop_baris4` varchar(255) DEFAULT ''",
            'kop_baris5' => "ALTER TABLE `sekolah` ADD COLUMN `kop_baris5` varchar(255) DEFAULT ''",
            'kop_baris6' => "ALTER TABLE `sekolah` ADD COLUMN `kop_baris6` varchar(255) DEFAULT ''",
            'kop_baris7' => "ALTER TABLE `sekolah` ADD COLUMN `kop_baris7` varchar(255) DEFAULT ''",
            'kop_styles' => 'ALTER TABLE `sekolah` ADD COLUMN `kop_styles` text',
        ];
        foreach ($alterMap as $colName => $sql) {
            if (!isset($cols[$colName])) {
                $pdo->exec($sql);
            }
        }
    } catch (Throwable $e) {
        // Abaikan jika hak akses ALTER TABLE dibatasi di hosting
    }
}

function get_school_profile(PDO $pdo): array
{
    ensure_school_columns($pdo);

    $defaultsRow = [
        'id' => 1,
        'nama_sekolah' => 'SMP Negeri 1 Nusantara',
        'npsn' => '20532184',
        'alamat' => 'Jl. Pendidikan No. 45',
        'kelurahan' => 'Menteng',
        'kecamatan' => 'Menteng',
        'kota' => 'Kota Jakarta Pusat',
        'provinsi' => 'DKI Jakarta',
        'telepon' => '(021) 3190-4421',
        'email' => 'akademik@smpn1nusantara.sch.id',
        'kepala_sekolah' => 'Dr. Hendra Wijaya, M.Pd.',
        'nip_kepala_sekolah' => '19710412 199802 1 003',
        'tahun_ajaran' => '2026/2027',
        'semester' => 'Ganjil',
        'tanggal_rapor' => '19 Oktober 2026',
        'hari_efektif' => 62,
        'app_name' => 'SiSTS SMP',
        'app_logo' => '',
        'logo_kiri' => '',
        'logo_kanan' => '',
        'kop_baris1' => 'PEMERINTAH DKI JAKARTA · DINAS PENDIDIKAN',
        'kop_baris2' => 'SMP NEGERI 1 NUSANTARA',
        'kop_baris3' => 'Jl. Pendidikan No. 45, Kec. Menteng, Kota Jakarta Pusat · NPSN: 20532184',
        'kop_baris4' => 'Telp. (021) 3190-4421 · Email: akademik@smpn1nusantara.sch.id',
        'kop_baris5' => '',
        'kop_baris6' => 'LAPORAN HASIL BELAJAR SUMATIF TENGAH SEMESTER (STS)',
        'kop_baris7' => 'Kurikulum Merdeka · Fase D (Tingkat SMP)',
        'kop_styles' => '',
    ];

    $row = $pdo->query('SELECT * FROM sekolah WHERE id = 1')->fetch();
    if (!is_array($row)) {
        $defaultsRow['kop_styles_array'] = default_kop_styles();
        return $defaultsRow;
    }

    foreach ($defaultsRow as $k => $defVal) {
        if (!array_key_exists($k, $row) || $row[$k] === null) {
            $row[$k] = $defVal;
        }
    }

    $decoded = json_decode((string) ($row['kop_styles'] ?? ''), true);
    if (!is_array($decoded)) {
        $decoded = [];
    }
    $defaults = default_kop_styles();
    $styles = [];
    foreach ($defaults as $key => $def) {
        $entry = isset($decoded[$key]) && is_array($decoded[$key]) ? $decoded[$key] : [];
        $styles[$key] = [
            'bold' => isset($entry['bold']) ? (bool) $entry['bold'] : $def['bold'],
            'italic' => isset($entry['italic']) ? (bool) $entry['italic'] : $def['italic'],
            'fontSize' => isset($entry['fontSize']) ? max(8, min(36, (int) $entry['fontSize'])) : $def['fontSize'],
        ];
    }
    $row['kop_styles_array'] = $styles;
    return $row;
}

function ensure_users_table(PDO $pdo): void
{
    try {
        $pdo->exec("CREATE TABLE IF NOT EXISTS `users` (
          `id` int NOT NULL AUTO_INCREMENT,
          `username` varchar(50) NOT NULL,
          `password_hash` varchar(255) NOT NULL,
          `role` enum('admin','guru') NOT NULL DEFAULT 'guru',
          `nama` varchar(120) NOT NULL,
          PRIMARY KEY (`id`),
          UNIQUE KEY `uq_username` (`username`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

        $brokenPlaceholderHash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
        $defaults = [
            ['username' => 'admin', 'pass' => 'admin123', 'role' => 'admin', 'nama' => 'Administrator Utama'],
            ['username' => 'guru',  'pass' => 'guru123',  'role' => 'guru',  'nama' => 'Guru Pengajar / Wali Kelas'],
        ];

        $findStmt = $pdo->prepare("SELECT id, password_hash FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1");
        $insStmt = $pdo->prepare("INSERT INTO users (username, password_hash, role, nama) VALUES (?, ?, ?, ?)");
        $fixStmt = $pdo->prepare("UPDATE users SET password_hash = ?, role = ? WHERE id = ?");

        foreach ($defaults as $acc) {
            $findStmt->execute([$acc['username']]);
            $existing = $findStmt->fetch();
            if (!$existing) {
                $insStmt->execute([
                    $acc['username'],
                    password_hash($acc['pass'], PASSWORD_DEFAULT),
                    $acc['role'],
                    $acc['nama'],
                ]);
            } elseif (($existing['password_hash'] ?? '') === $brokenPlaceholderHash || ($existing['password_hash'] ?? '') === '') {
                $fixStmt->execute([
                    password_hash($acc['pass'], PASSWORD_DEFAULT),
                    $acc['role'],
                    (int) $existing['id'],
                ]);
            }
        }
    } catch (Throwable $e) {
        // ignore
    }
}
