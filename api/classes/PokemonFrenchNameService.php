<?php
declare(strict_types=1);

class PokemonFrenchNameService
{
    private PDO $pdo;
    private string $baseUrl;
    /** @var array<int, string> */
    private array $speciesCache = [];

    /** Corrections FR (PokéAPI parfois imprécis sur les formes). */
    private const DISPLAY_OVERRIDES = [
        'landorus-incarnate'  => 'Fulguris',
        'landorus-therian'    => 'Fulguris',
        'thundurus-incarnate' => 'Fulguris',
        'thundurus-therian'   => 'Fulguris',
        'tornadus-incarnate'  => 'Boréas',
        'tornadus-therian'    => 'Boréas',
        'enamorus-incarnate'  => 'Amovénus',
        'enamorus-therian'    => 'Amovénus',
    ];

    public function __construct(string $baseUrl = 'https://pokeapi.co/api/v2')
    {
        $this->pdo = Database::getInstance()->pdo();
        $this->baseUrl = rtrim($baseUrl, '/');
    }

    public function syncAll(): int
    {
        $stmt = $this->pdo->query(
            'SELECT id, species_id FROM pokemon WHERE species_id IS NOT NULL ORDER BY id ASC'
        );
        $update = $this->pdo->prepare(
            'UPDATE pokemon SET display_name = :name WHERE id = :id'
        );

        $count = 0;
        while ($row = $stmt->fetch()) {
            $speciesId = (int) $row['species_id'];
            $fr = $this->getFrenchNameForSpecies($speciesId);
            if ($fr === null) {
                continue;
            }
            $update->execute([
                ':name' => $fr,
                ':id'   => (int) $row['id'],
            ]);
            $count++;
            if ($count % 100 === 0) {
                echo "  Noms FR : {$count}\n";
            }
            usleep(50_000);
        }

        return $count;
    }

    public function applyDisplayOverrides(): int
    {
        $update = $this->pdo->prepare(
            'UPDATE pokemon SET display_name = :name WHERE name = :slug'
        );
        $n = 0;
        foreach (self::DISPLAY_OVERRIDES as $slug => $label) {
            $update->execute([':name' => $label, ':slug' => $slug]);
            $n += $update->rowCount();
        }
        return $n;
    }

    public function getFrenchNameForSpecies(int $speciesId): ?string
    {
        if (isset($this->speciesCache[$speciesId])) {
            return $this->speciesCache[$speciesId];
        }

        $url = $this->baseUrl . '/pokemon-species/' . $speciesId . '/';
        $data = $this->fetchJson($url);
        if ($data === null) {
            return null;
        }

        foreach ($data['names'] ?? [] as $entry) {
            if (($entry['language']['name'] ?? '') === 'fr') {
                $name = (string) ($entry['name'] ?? '');
                $this->speciesCache[$speciesId] = $name;
                return $name;
            }
        }

        return null;
    }

    public function displayNameForSlug(string $slug): ?string
    {
        if ($slug === '') {
            return null;
        }
        $resolved = PokemonSlugResolver::resolve($slug);
        if (isset(self::DISPLAY_OVERRIDES[$resolved])) {
            return self::DISPLAY_OVERRIDES[$resolved];
        }
        $stmt = $this->pdo->prepare(
            'SELECT display_name FROM pokemon WHERE name = :slug LIMIT 1'
        );
        $stmt->execute([':slug' => $resolved]);
        $name = $stmt->fetchColumn();
        return $name ? (string) $name : null;
    }

    private function fetchJson(string $url): ?array
    {
        $ctx = stream_context_create([
            'http' => ['timeout' => 15, 'header' => "Accept: application/json\r\n"],
        ]);
        $raw = @file_get_contents($url, false, $ctx);
        if ($raw === false) {
            return null;
        }
        $data = json_decode($raw, true);
        return is_array($data) ? $data : null;
    }
}
