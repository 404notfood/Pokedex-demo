<?php
declare(strict_types=1);

class GiovanniRotationService
{
    private string $dataFile;
    private PDO $pdo;

    public function __construct(?string $dataFile = null)
    {
        $this->pdo = Database::getInstance()->pdo();
        $this->dataFile = $dataFile ?? dirname(__DIR__, 2) . '/data/giovanni.json';
    }

    public function getCurrent(): array
    {
        if (!is_file($this->dataFile)) {
            return ['available' => false, 'error' => 'Fichier giovanni.json introuvable.'];
        }

        $data = json_decode(file_get_contents($this->dataFile) ?: '', true);
        if (!is_array($data)) {
            return ['available' => false, 'error' => 'JSON Giovanni invalide.'];
        }

        $lineup = $data['lineup'] ?? [];
        $slot1 = $this->resolveSlot($lineup['slot1'] ?? null);
        $slot2 = array_map(fn($s) => $this->resolveSlot($s), $lineup['slot2'] ?? []);
        $slot3 = $this->resolveSlot($lineup['slot3_current'] ?? null, true);

        $counterSvc = new PokemonCounterService();
        $giovanniSlugs = [];
        if ($slot1 && !empty($slot1['slug'])) {
            $giovanniSlugs[] = $slot1['slug'];
        }
        foreach (array_filter($slot2) as $s) {
            if (!empty($s['slug'])) {
                $giovanniSlugs[] = $s['slug'];
            }
        }
        if ($slot3 && !empty($slot3['slug'])) {
            $giovanniSlugs[] = $slot3['slug'];
        }

        return [
            'available'        => true,
            'updated_at'       => $data['updated_at'] ?? null,
            'event'            => $data['event_fr'] ?? null,
            'source_url'       => $data['source_url'] ?? null,
            'note'             => $data['note_fr'] ?? null,
            'slot1'            => $slot1,
            'slot2'            => array_values(array_filter($slot2)),
            'slot3'            => $slot3,
            'pokemon_counters' => $counterSvc->countersForMany($giovanniSlugs, 6),
        ];
    }

    /**
     * Tente de récupérer la rotation depuis Leek Duck (page SPA → fallback fichier local).
     */
    public function fetchAndUpdate(): array
    {
        $current = $this->getCurrent();
        $fetched = $this->tryFetchFromWeb();

        if ($fetched !== null) {
            $existing = json_decode(file_get_contents($this->dataFile) ?: '', true) ?? [];
            $existing['lineup']['slot3_current'] = $fetched['slot3'];
            $existing['updated_at'] = date('Y-m-d');
            $existing['fetched_at'] = date('c');
            file_put_contents(
                $this->dataFile,
                json_encode($existing, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
            );
            return ['updated' => true, 'slot3' => $fetched['slot3'], 'source' => 'web'];
        }

        return [
            'updated' => false,
            'message' => 'Impossible de récupérer en ligne (Leek Duck = SPA). Utilise data/giovanni.json ou mets à jour manuellement.',
            'current' => $current['slot3'] ?? null,
        ];
    }

    private function tryFetchFromWeb(): ?array
    {
        $urls = [
            'https://raw.githubusercontent.com/pokemongo-dev-contrib/pokemongo-game-master/master/versions/latest/GAME_MASTER.json',
        ];

        foreach ($urls as $url) {
            $ctx = stream_context_create(['http' => ['timeout' => 8]]);
            $raw = @file_get_contents($url, false, $ctx);
            if ($raw === false) {
                continue;
            }
            if (preg_match('/Giovanni|giovanni/i', $raw) && preg_match('/landorus|mewtwo|regirock|ho-oh|lugia/i', $raw, $m)) {
                return ['slot3' => ['slug' => strtolower($m[0]), 'shadow' => true]];
            }
        }

        return null;
    }

    private function resolveSlot(?array $slot, bool $isCurrent = false): ?array
    {
        if (!$slot || empty($slot['slug'])) {
            return null;
        }
        $slug = PokemonSlugResolver::resolve((string) $slot['slug']);
        $stmt = $this->pdo->prepare(
            'SELECT id, name, display_name, sprite, primary_type
             FROM pokemon WHERE name = :slug LIMIT 1'
        );
        $stmt->execute([':slug' => $slug]);
        $row = $stmt->fetch();

        $display = $row ? (string) $row['display_name'] : (string) $slot['slug'];
        if (!empty($slot['note_fr'])) {
            $display .= ' — ' . $slot['note_fr'];
        }

        return [
            'slug'         => $slug,
            'display_name' => $display,
            'sprite'       => $row ? (string) $row['sprite'] : '',
            'primary_type' => $row ? (string) $row['primary_type'] : '',
            'shadow'       => !empty($slot['shadow']),
            'is_current'   => $isCurrent,
            'since'        => $slot['since'] ?? null,
        ];
    }

    /** @return string[] */
    private function weaknessesForSlot(string $slot, ?array $slot3): array
    {
        return match ($slot) {
            'slot1' => ['fighting'],
            'slot2' => ['water', 'ground', 'fighting', 'electric'],
            'slot3' => ['ice', 'fairy', 'water'],
            default => ['fighting', 'water', 'grass', 'fairy'],
        };
    }
}
