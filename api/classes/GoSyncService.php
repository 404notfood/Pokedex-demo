<?php
declare(strict_types=1);

class GoSyncService
{
    private PDO $pdo;

    /** Pokémon disponibles dans GO (approx. jusqu'à Paldea / DLC 2025). */
    private const GO_MAX_NATIONAL_ID = 1025;

    public function __construct()
    {
        $this->pdo = Database::getInstance()->pdo();
    }

    public function markGoPokemon(): int
    {
        $stmt = $this->pdo->prepare(
            'UPDATE pokemon SET in_pokemon_go = 1 WHERE id <= :maxId'
        );
        $stmt->execute([':maxId' => self::GO_MAX_NATIONAL_ID]);

        $blocklist = [
            'missingno', 'syclant', 'syclar', 'froslass-mega',
        ];
        if (!empty($blocklist)) {
            $placeholders = implode(',', array_fill(0, count($blocklist), '?'));
            $stmt = $this->pdo->prepare(
                "UPDATE pokemon SET in_pokemon_go = 0 WHERE name IN ({$placeholders})"
            );
            $stmt->execute($blocklist);
        }

        $stmt = $this->pdo->query('SELECT COUNT(*) FROM pokemon WHERE in_pokemon_go = 1');
        return (int) $stmt->fetchColumn();
    }
}
