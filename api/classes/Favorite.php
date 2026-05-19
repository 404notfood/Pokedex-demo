<?php
declare(strict_types=1);

class Favorite
{
    public int $id;
    public int $userId;
    public int $pokemonId;
    public string $pokemonName;
    public string $createdAt;

    private function __construct(int $id, int $userId, int $pokemonId, string $pokemonName, string $createdAt)
    {
        $this->id          = $id;
        $this->userId      = $userId;
        $this->pokemonId   = $pokemonId;
        $this->pokemonName = $pokemonName;
        $this->createdAt   = $createdAt;
    }

    public static function fromRow(array $row): self
    {
        return new self(
            (int) $row['id'],
            (int) $row['user_id'],
            (int) $row['pokemon_id'],
            (string) $row['pokemon_name'],
            (string) $row['created_at']
        );
    }

    /**
     * @return Favorite[]
     */
    public static function listByUser(int $userId): array
    {
        $pdo = Database::getInstance()->pdo();
        $stmt = $pdo->prepare(
            'SELECT * FROM favorites WHERE user_id = :uid ORDER BY pokemon_id ASC'
        );
        $stmt->execute([':uid' => $userId]);
        $rows = $stmt->fetchAll();
        return array_map(fn(array $row) => self::fromRow($row), $rows);
    }

    public static function add(int $userId, int $pokemonId, string $pokemonName): bool
    {
        $pdo = Database::getInstance()->pdo();
        $stmt = $pdo->prepare(
            'INSERT IGNORE INTO favorites (user_id, pokemon_id, pokemon_name)
             VALUES (:uid, :pid, :name)'
        );
        $stmt->execute([
            ':uid'  => $userId,
            ':pid'  => $pokemonId,
            ':name' => $pokemonName,
        ]);
        return $stmt->rowCount() > 0;
    }

    public static function remove(int $userId, int $pokemonId): bool
    {
        $pdo = Database::getInstance()->pdo();
        $stmt = $pdo->prepare(
            'DELETE FROM favorites WHERE user_id = :uid AND pokemon_id = :pid'
        );
        $stmt->execute([
            ':uid' => $userId,
            ':pid' => $pokemonId,
        ]);
        return $stmt->rowCount() > 0;
    }

    public function toArray(): array
    {
        return [
            'id'           => $this->id,
            'pokemon_id'   => $this->pokemonId,
            'pokemon_name' => $this->pokemonName,
            'created_at'   => $this->createdAt,
        ];
    }
}
