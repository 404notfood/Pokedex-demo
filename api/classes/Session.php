<?php
declare(strict_types=1);

class Session
{
    private static bool $started = false;

    public static function start(array $config): void
    {
        if (self::$started) {
            return;
        }
        if (session_status() === PHP_SESSION_NONE) {
            session_name($config['name']);
            session_set_cookie_params([
                'lifetime' => $config['lifetime'],
                'path'     => '/',
                'secure'   => false,
                'httponly' => true,
                'samesite' => 'Lax',
            ]);
            session_start();
        }
        self::$started = true;
    }

    public static function userId(): ?int
    {
        return isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : null;
    }

    public static function setUser(int $id, string $username, string $email): void
    {
        $_SESSION['user_id']  = $id;
        $_SESSION['username'] = $username;
        $_SESSION['email']    = $email;
    }

    public static function destroy(): void
    {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(
                session_name(),
                '',
                time() - 42000,
                $params['path'],
                $params['domain'],
                $params['secure'],
                $params['httponly']
            );
        }
        session_destroy();
    }

    public static function requireAuth(): int
    {
        $id = self::userId();
        if ($id === null) {
            Response::error('Authentification requise.', 401);
        }
        return $id;
    }

    public static function currentUser(): ?array
    {
        if (self::userId() === null) {
            return null;
        }
        return [
            'id'       => $_SESSION['user_id'],
            'username' => $_SESSION['username'] ?? null,
            'email'    => $_SESSION['email'] ?? null,
        ];
    }
}
