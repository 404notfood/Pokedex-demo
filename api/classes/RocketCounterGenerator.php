<?php
declare(strict_types=1);

class RocketCounterGenerator
{
    private PDO $pdo;

    /** Meilleurs attaquants GO par type (ordre = priorité). */
    private const TOP_BY_TYPE = [
        'normal'   => ['machamp', 'lucario', 'conkeldurr', 'terrakion', 'buzzwole', 'hariyama', 'poliwrath', 'staraptor', 'snorlax', 'ursaluna'],
        'fire'     => ['kyogre', 'swampert', 'blastoise', 'greninja', 'kingler', 'empoleon', 'gyarados', 'poliwrath', 'lapras', 'samurott-hisui'],
        'water'    => ['kartana', 'venusaur', 'roserade', 'tangrowth', 'leafeon', 'meganium', 'sceptile', 'tapu-bulu', 'raikou', 'magnezone'],
        'electric' => ['garchomp', 'excadrill', 'rhyperior', 'landorus-incarnate', 'mamoswine', 'gliscor', 'swampert', 'donphan', 'flygon', 'nidoking'],
        'grass'    => ['charizard', 'moltres', 'blaziken', 'darmanitan-galar-standard', 'chandelure', 'infernape', 'heatran', 'flareon', 'magmar', 'rapidash-galar'],
        'ice'      => ['machamp', 'lucario', 'conkeldurr', 'terrakion', 'metagross', 'excadrill', 'breloom', 'poliwrath', 'hariyama', 'flareon'],
        'fighting' => ['mewtwo', 'gardevoir', 'espeon', 'latios', 'honchkrow', 'tornadus-incarnate', 'staraptor', 'braviary', 'togekiss', 'alakazam'],
        'poison'   => ['garchomp', 'excadrill', 'rhyperior', 'landorus-incarnate', 'mewtwo', 'alakazam', 'metagross', 'swampert', 'donphan', 'nidoking'],
        'ground'   => ['kartana', 'venusaur', 'roserade', 'tangrowth', 'leafeon', 'meganium', 'sceptile', 'tapu-bulu', 'swampert', 'kyogre'],
        'flying'   => ['zapdos', 'magnezone', 'electivire', 'raikou', 'tyranitar', 'rampardos', 'regirock', 'terrakion', 'luxray', 'thundurus-incarnate'],
        'psychic'  => ['darkrai', 'gengar', 'chandelure', 'hydreigon', 'tyranitar', 'weavile', 'honchkrow', 'absol', 'houndoom', 'moltres'],
        'bug'      => ['charizard', 'moltres', 'blaziken', 'darmanitan-galar-standard', 'heatran', 'chandelure', 'infernape', 'flareon', 'rapidash-galar', 'magmar'],
        'rock'     => ['machamp', 'conkeldurr', 'lucario', 'swampert', 'kyogre', 'greninja', 'empoleon', 'kingler', 'poliwrath', 'metagross'],
        'ghost'    => ['darkrai', 'gengar', 'hydreigon', 'tyranitar', 'weavile', 'honchkrow', 'chandelure', 'moltres', 'absol', 'houndoom'],
        'dragon'   => ['gardevoir', 'sylveon', 'togekiss', 'mamoswine', 'darmanitan-galar-standard', 'glaceon', 'mewtwo', 'rayquaza', 'dialga', 'palkia'],
        'dark'     => ['gardevoir', 'sylveon', 'togekiss', 'machamp', 'lucario', 'conkeldurr', 'garchomp', 'excadrill', 'breloom', 'terrakion'],
        'steel'    => ['charizard', 'moltres', 'blaziken', 'heatran', 'infernape', 'flareon', 'chandelure', 'magmar', 'darmanitan-galar-standard', 'reshiram'],
        'fairy'    => ['metagross', 'dialga', 'gengar', 'muk', 'excadrill', 'garchomp', 'moltres', 'heatran', 'salamence', 'rayquaza'],
    ];

    private const TYPE_NOTES = [
        'normal'   => 'Combat',
        'fire'     => 'Eau',
        'water'    => 'Plante / Électrik',
        'electric' => 'Sol',
        'grass'    => 'Feu / Glace',
        'ice'      => 'Combat / Feu',
        'fighting' => 'Vol / Psy',
        'poison'   => 'Sol / Psy',
        'ground'   => 'Plante / Eau',
        'flying'   => 'Électrik / Roche',
        'psychic'  => 'Ténèbres / Spectre',
        'bug'      => 'Feu / Vol',
        'rock'     => 'Combat / Eau',
        'ghost'    => 'Ténèbres / Spectre',
        'dragon'   => 'Glace / Fée',
        'dark'     => 'Combat / Fée',
        'steel'    => 'Feu / Combat',
        'fairy'    => 'Poison / Acier',
    ];

    public function __construct()
    {
        $this->pdo = Database::getInstance()->pdo();
    }

    /** @return string[] */
    public static function topSlugsForType(string $type): array
    {
        return self::TOP_BY_TYPE[$type] ?? [];
    }

    public function build(array $weaknessTypes, array $manual = [], int $limit = 10): array
    {
        $seen = [];
        $out = [];

        foreach ($manual as $entry) {
            $slug = PokemonSlugResolver::resolve((string) ($entry['slug'] ?? ''));
            if ($slug === '' || isset($seen[$slug])) {
                continue;
            }
            $resolved = $this->resolveCounter($slug, $entry['note'] ?? null);
            if ($resolved === null) {
                continue;
            }
            $seen[$slug] = true;
            $out[] = $resolved;
            if (count($out) >= $limit) {
                return $out;
            }
        }

        $types = $weaknessTypes;
        if (empty($types)) {
            $types = ['fighting', 'water', 'grass'];
        }

        foreach ($types as $type) {
            foreach (self::TOP_BY_TYPE[$type] ?? [] as $slug) {
                if (isset($seen[$slug])) {
                    continue;
                }
                $resolved = $this->resolveCounter($slug, self::TYPE_NOTES[$type] ?? 'Contre efficace');
                if ($resolved === null) {
                    continue;
                }
                $seen[$slug] = true;
                $out[] = $resolved;
                if (count($out) >= $limit) {
                    return $out;
                }
            }
        }

        $stmt = $this->pdo->prepare(
            'SELECT name FROM pokemon
             WHERE in_pokemon_go = 1 AND primary_type IN (' .
            implode(',', array_fill(0, count($types), '?')) .
            ') ORDER BY hp DESC LIMIT 20'
        );
        $stmt->execute($types);
        foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $slug) {
            $slug = (string) $slug;
            if (isset($seen[$slug])) {
                continue;
            }
            $resolved = $this->resolveCounter($slug, 'Complément GO');
            if ($resolved === null) {
                continue;
            }
            $seen[$slug] = true;
            $out[] = $resolved;
            if (count($out) >= $limit) {
                break;
            }
        }

        return $out;
    }

    private function resolveCounter(string $slug, ?string $note): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT id, name, display_name, sprite, primary_type
             FROM pokemon WHERE name = :slug AND in_pokemon_go = 1 LIMIT 1'
        );
        $stmt->execute([':slug' => $slug]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }

        $types = $this->getTypes((int) $row['id']);

        return [
            'name'    => (string) $row['display_name'],
            'slug'    => (string) $row['name'],
            'types'   => $types,
            'note'    => $note,
            'sprite'  => (string) $row['sprite'],
            'pokemon' => [
                'id'           => (int) $row['id'],
                'name'         => (string) $row['name'],
                'display_name' => (string) $row['display_name'],
                'sprite'       => (string) $row['sprite'],
                'primary_type' => (string) $row['primary_type'],
            ],
        ];
    }

    /** @return string[] */
    private function getTypes(int $id): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT type_name FROM pokemon_types WHERE pokemon_id = :id ORDER BY slot ASC'
        );
        $stmt->execute([':id' => $id]);
        return array_column($stmt->fetchAll(), 'type_name');
    }
}
