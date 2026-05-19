<?php
declare(strict_types=1);

class PokemonCounterService
{
    private PDO $pdo;
    private RocketCounterGenerator $generator;

    public function __construct()
    {
        $this->pdo = Database::getInstance()->pdo();
        $this->generator = new RocketCounterGenerator();
    }

    /**
     * Contres pour un Pokémon adverse précis (leaders / Giovanni).
     *
     * @return array<string, mixed>|null
     */
    public function countersForSlug(string $slug, int $limit = 6): ?array
    {
        $slug = PokemonSlugResolver::resolve($slug);
        $stmt = $this->pdo->prepare(
            'SELECT p.id, p.name, p.display_name, p.sprite, p.primary_type
             FROM pokemon p WHERE p.name = :slug LIMIT 1'
        );
        $stmt->execute([':slug' => $slug]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }

        $id = (int) $row['id'];
        $types = $this->getTypes($id);
        $weaknesses = TypeChart::weaknessMultipliers($types);

        $manual = [];
        foreach ($weaknesses as $attackType => $mult) {
            foreach (RocketCounterGenerator::topSlugsForType($attackType) as $counterSlug) {
                if ($counterSlug === $slug) {
                    continue;
                }
                $label = TypeChart::labelFr($attackType);
                $note = $mult >= 4.0 ? "×{$mult} ultra efficace ({$label})" : "Super efficace ({$label})";
                $manual[] = ['slug' => $counterSlug, 'note' => $note];
            }
        }

        $counters = $this->generator->build(array_keys($weaknesses), $manual, $limit);

        $weakList = [];
        foreach ($weaknesses as $t => $m) {
            $weakList[] = ['type' => $t, 'label' => TypeChart::labelFr($t), 'multiplier' => $m];
        }

        return [
            'slug'         => $slug,
            'display_name' => (string) $row['display_name'],
            'sprite'       => (string) $row['sprite'],
            'types'        => $types,
            'weaknesses'   => $weakList,
            'counters'     => $counters,
        ];
    }

    /**
     * @param string[] $slugs
     * @return array<int, array<string, mixed>>
     */
    public function countersForMany(array $slugs, int $limitPer = 6): array
    {
        $seen = [];
        $out = [];
        foreach ($slugs as $raw) {
            $slug = PokemonSlugResolver::resolve((string) $raw);
            if ($slug === '' || isset($seen[$slug])) {
                continue;
            }
            $seen[$slug] = true;
            $block = $this->countersForSlug($slug, $limitPer);
            if ($block !== null) {
                $out[] = $block;
            }
        }
        return $out;
    }

    /** @return string[] */
    private function getTypes(int $id): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT type_name FROM pokemon_types WHERE pokemon_id = :id ORDER BY slot ASC'
        );
        $stmt->execute([':id' => $id]);
        $types = array_column($stmt->fetchAll(), 'type_name');
        if (!empty($types)) {
            return $types;
        }
        $stmt = $this->pdo->prepare('SELECT primary_type FROM pokemon WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $primary = $stmt->fetchColumn();
        return $primary ? [(string) $primary] : ['normal'];
    }
}
