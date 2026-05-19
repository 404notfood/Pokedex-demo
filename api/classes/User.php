<?php
declare(strict_types=1);

class User
{
    public int $id;
    public string $username;
    public string $email;
    public string $passwordHash;

    private function __construct(int $id, string $username, string $email, string $passwordHash)
    {
        $this->id           = $id;
        $this->username     = $username;
        $this->email        = $email;
        $this->passwordHash = $passwordHash;
    }

    public static function fromRow(array $row): self
    {
        return new self(
            (int) $row['id'],
            (string) $row['username'],
            (string) $row['email'],
            (string) $row['password_hash']
        );
    }

    public static function findByEmail(string $email): ?self
    {
        $pdo = Database::getInstance()->pdo();
        $stmt = $pdo->prepare('SELECT * FROM users WHERE email = :email LIMIT 1');
        $stmt->execute([':email' => $email]);
        $row = $stmt->fetch();
        return $row ? self::fromRow($row) : null;
    }

    public static function findByUsername(string $username): ?self
    {
        $pdo = Database::getInstance()->pdo();
        $stmt = $pdo->prepare('SELECT * FROM users WHERE username = :username LIMIT 1');
        $stmt->execute([':username' => $username]);
        $row = $stmt->fetch();
        return $row ? self::fromRow($row) : null;
    }

    public static function create(string $username, string $email, string $plainPassword): self
    {
        $pdo = Database::getInstance()->pdo();
        $hash = password_hash($plainPassword, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare(
            'INSERT INTO users (username, email, password_hash) VALUES (:u, :e, :p)'
        );
        $stmt->execute([
            ':u' => $username,
            ':e' => $email,
            ':p' => $hash,
        ]);
        return new self((int) $pdo->lastInsertId(), $username, $email, $hash);
    }

    public function verifyPassword(string $plainPassword): bool
    {
        return password_verify($plainPassword, $this->passwordHash);
    }

    public function toArray(): array
    {
        return [
            'id'       => $this->id,
            'username' => $this->username,
            'email'    => $this->email,
        ];
    }
}
