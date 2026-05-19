<?php
declare(strict_types=1);

class RocketRepository
{
    private PDO $pdo;
    private PokemonFrenchNameService $names;

    public function __construct()
    {
        $this->pdo = Database::getInstance()->pdo();
        $this->names = new PokemonFrenchNameService();
    }

    public function countAll(): int
    {
        $stmt = $this->pdo->query('SELECT COUNT(*) FROM rocket_opponents');
        return (int) $stmt->fetchColumn();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function list(?string $role = null, ?string $type = null): array
    {
        $where = ['1=1'];
        $params = [];

        if ($role !== null && $role !== '') {
            $where[] = 'role = :role';
            $params[':role'] = $role;
        }
        if ($type !== null && $type !== '') {
            $where[] = 'type_slug = :type';
            $params[':type'] = $type;
        }

        $sql = 'SELECT id, slug, role, title, type_slug, gender, taunt_fr, weakness_types, sort_order
                FROM rocket_opponents
                WHERE ' . implode(' AND ', $where) . '
                ORDER BY sort_order ASC, title ASC';
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        return array_map(fn(array $r) => $this->mapSummary($r), $rows);
    }

    public function findBySlug(string $slug): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM rocket_opponents WHERE slug = :slug LIMIT 1');
        $stmt->execute([':slug' => $slug]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }

        $id = (int) $row['id'];
        $weak = json_decode((string) ($row['weakness_types'] ?? '[]'), true);
        if (!is_array($weak)) {
            $weak = [];
        }

        $lineups = $this->getLineups($id);
        $role = (string) $row['role'];

        $detail = $this->mapDetail(
            $row,
            $lineups,
            in_array($role, ['leader', 'boss'], true) ? [] : $this->getCounters($id, $weak)
        );

        if (in_array($role, ['leader', 'boss'], true)) {
            $slugs = [];
            foreach ($lineups as $lineup) {
                foreach ($lineup as $poke) {
                    if (!empty($poke['slug'])) {
                        $slugs[] = (string) $poke['slug'];
                    }
                }
            }
            $detail['counter_mode'] = 'per_pokemon';
            $detail['pokemon_counters'] = (new PokemonCounterService())->countersForMany($slugs, 6);
        } else {
            $detail['counter_mode'] = 'team';
        }

        if ($slug === 'boss-giovanni') {
            $detail['giovanni'] = (new GiovanniRotationService())->getCurrent();
        }

        return $detail;
    }

    /**
     * @return array<int, array<int, array<string, mixed>>>
     */
    private function getLineups(int $opponentId): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT lineup_index, slot, pokemon_name, pokemon_slug
             FROM rocket_lineup_slots
             WHERE opponent_id = :id
             ORDER BY lineup_index ASC, slot ASC'
        );
        $stmt->execute([':id' => $opponentId]);
        $lineups = [];
        foreach ($stmt->fetchAll() as $row) {
            $idx = (int) $row['lineup_index'];
            $slug = (string) ($row['pokemon_slug'] ?? '');
            $fr = $this->names->displayNameForSlug($slug);
            $lineups[$idx][] = [
                'slot'         => (int) $row['slot'],
                'name'         => $fr ?? (string) $row['pokemon_name'],
                'slug'         => $slug,
                'sprite'       => $this->spriteForSlug($slug),
            ];
        }
        return array_values($lineups);
    }

    /**
     * @param string[] $weaknessTypes
     * @return array<int, array<string, mixed>>
     */
    private function getCounters(int $opponentId, array $weaknessTypes): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT counter_name, counter_slug, counter_types, priority, note_fr
             FROM rocket_counters
             WHERE opponent_id = :id
             ORDER BY priority ASC'
        );
        $stmt->execute([':id' => $opponentId]);

        $manual = [];
        foreach ($stmt->fetchAll() as $row) {
            $types = json_decode((string) ($row['counter_types'] ?? '[]'), true);
            $manual[] = [
                'slug'  => (string) ($row['counter_slug'] ?? ''),
                'name'  => (string) $row['counter_name'],
                'types' => is_array($types) ? $types : [],
                'note'  => $row['note_fr'],
            ];
        }

        $generator = new RocketCounterGenerator();
        return $generator->build($weaknessTypes, $manual, 10);
    }

    private function spriteForSlug(string $slug): string
    {
        if ($slug === '') {
            return '';
        }
        $slug = PokemonSlugResolver::resolve($slug);
        $stmt = $this->pdo->prepare('SELECT sprite FROM pokemon WHERE name = :slug LIMIT 1');
        $stmt->execute([':slug' => $slug]);
        $sprite = $stmt->fetchColumn();
        return $sprite ? (string) $sprite : '';
    }

    private function mapSummary(array $row): array
    {
        $weak = json_decode((string) ($row['weakness_types'] ?? '[]'), true);
        return [
            'slug'       => (string) $row['slug'],
            'role'       => (string) $row['role'],
            'title'      => (string) $row['title'],
            'type'       => (string) $row['type_slug'],
            'gender'     => $row['gender'],
            'taunt'      => (string) $row['taunt_fr'],
            'weaknesses' => is_array($weak) ? $weak : [],
        ];
    }

    /**
     * @param array<int, array<int, array<string, mixed>>> $lineups
     * @param array<int, array<string, mixed>> $counters
     */
    private function mapDetail(array $row, array $lineups, array $counters): array
    {
        $weak = json_decode((string) ($row['weakness_types'] ?? '[]'), true);
        return [
            'slug'       => (string) $row['slug'],
            'role'       => (string) $row['role'],
            'title'      => (string) $row['title'],
            'type'       => (string) $row['type_slug'],
            'gender'     => $row['gender'],
            'taunt'      => (string) $row['taunt_fr'],
            'tips'       => $row['tips_fr'],
            'weaknesses' => is_array($weak) ? $weak : [],
            'lineups'    => $lineups,
            'counters'   => $counters,
            'counter_mode' => 'team',
        ];
    }
}
