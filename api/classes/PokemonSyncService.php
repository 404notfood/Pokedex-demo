<?php
declare(strict_types=1);

class PokemonSyncService
{
    private PDO $pdo;
    private string $baseUrl;

    public function __construct(string $baseUrl)
    {
        $this->pdo = Database::getInstance()->pdo();
        $this->baseUrl = rtrim($baseUrl, '/');
    }

    public function syncAll(): array
    {
        set_time_limit(0);
        return [
            'pokemon'    => $this->syncPokemon(),
            'regions'    => $this->syncRegions(),
            'evolutions' => $this->syncEvolutions(),
        ];
    }

    private function fetchJson(string $url): array
    {
        $ctx = stream_context_create([
            'http' => ['timeout' => 30, 'header' => "Accept: application/json\r\n"],
        ]);
        $raw = @file_get_contents($url, false, $ctx);
        if ($raw === false) {
            throw new RuntimeException('Echec requete : ' . $url);
        }
        $data = json_decode($raw, true);
        if (!is_array($data)) {
            throw new RuntimeException('JSON invalide : ' . $url);
        }
        return $data;
    }

    public function syncPokemon(): int
    {
        $count = 0;
        $url = $this->baseUrl . '/pokemon?limit=100';

        $upsert = $this->pdo->prepare(
            'INSERT INTO pokemon (id, name, display_name, sprite, sprite_shiny, sprite_hd, sprite_hd_shiny,
             primary_type, species_id, height, weight, hp, stats, abilities)
             VALUES (:id, :name, :display_name, :sprite, :sprite_shiny, :sprite_hd, :sprite_hd_shiny,
             :primary_type, :species_id, :height, :weight, :hp, :stats, :abilities)
             ON DUPLICATE KEY UPDATE
             name=VALUES(name), display_name=VALUES(display_name),
             sprite=VALUES(sprite), sprite_shiny=VALUES(sprite_shiny),
             sprite_hd=VALUES(sprite_hd), sprite_hd_shiny=VALUES(sprite_hd_shiny),
             primary_type=VALUES(primary_type), species_id=VALUES(species_id),
             height=VALUES(height), weight=VALUES(weight), hp=VALUES(hp),
             stats=VALUES(stats), abilities=VALUES(abilities)'
        );

        $delTypes = $this->pdo->prepare('DELETE FROM pokemon_types WHERE pokemon_id = :id');
        $insType = $this->pdo->prepare(
            'INSERT INTO pokemon_types (pokemon_id, type_name, slot) VALUES (:pid, :type, :slot)'
        );

        while ($url) {
            $page = $this->fetchJson($url);
            foreach ($page['results'] as $item) {
                $parts = explode('/', trim($item['url'], '/'));
                $id = (int) end($parts);
                $detail = $this->fetchJson($this->baseUrl . '/pokemon/' . $id);

                $types = array_map(
                    fn(array $t) => (string) $t['type']['name'],
                    $detail['types'] ?? []
                );
                $primaryType = $types[0] ?? 'normal';

                $art = $detail['sprites']['other']['official-artwork']['front_default'] ?? null;
                $artShiny = $detail['sprites']['other']['official-artwork']['front_shiny'] ?? null;
                $sprite = $art ?: ($detail['sprites']['front_default'] ?? '');
                $spriteShiny = $artShiny ?: ($detail['sprites']['front_shiny'] ?? '');

                $stats = array_map(fn(array $s) => [
                    'name'  => (string) $s['stat']['name'],
                    'value' => (int) $s['base_stat'],
                ], $detail['stats'] ?? []);

                $hp = 0;
                foreach ($stats as $s) {
                    if ($s['name'] === 'hp') {
                        $hp = $s['value'];
                    }
                }

                $abilities = array_map(
                    fn(array $a) => (string) $a['ability']['name'],
                    $detail['abilities'] ?? []
                );

                $speciesParts = explode('/', trim((string) $detail['species']['url'], '/'));
                $speciesId = (int) end($speciesParts);

                $displayName = ucwords(str_replace('-', ' ', (string) $detail['name']));
                $frService = new PokemonFrenchNameService($this->baseUrl);
                $frName = $frService->getFrenchNameForSpecies($speciesId);
                if ($frName !== null && $frName !== '') {
                    $displayName = $frName;
                }

                $upsert->execute([
                    ':id'              => $id,
                    ':name'            => (string) $detail['name'],
                    ':display_name'    => $displayName,
                    ':sprite'          => $sprite,
                    ':sprite_shiny'    => $spriteShiny,
                    ':sprite_hd'       => $sprite,
                    ':sprite_hd_shiny' => $spriteShiny,
                    ':primary_type'    => $primaryType,
                    ':species_id'      => $speciesId,
                    ':height'          => (int) ($detail['height'] ?? 0),
                    ':weight'          => (int) ($detail['weight'] ?? 0),
                    ':hp'              => $hp,
                    ':stats'           => json_encode($stats, JSON_UNESCAPED_UNICODE),
                    ':abilities'       => json_encode($abilities, JSON_UNESCAPED_UNICODE),
                ]);

                $delTypes->execute([':id' => $id]);
                foreach ($types as $slot => $typeName) {
                    $insType->execute([
                        ':pid'  => $id,
                        ':type' => $typeName,
                        ':slot' => $slot,
                    ]);
                }

                $count++;
                if ($count % 50 === 0) {
                    echo "  Pokemon synchronises : {$count}\n";
                }
            }
            $url = $page['next'] ?? null;
        }

        return $count;
    }

    public function syncRegions(): int
    {
        $this->pdo->exec('DELETE FROM region_pokemon');
        $insert = $this->pdo->prepare(
            'INSERT IGNORE INTO region_pokemon (region_slug, pokemon_id) VALUES (:region, :pid)'
        );

        $regions = $this->pdo->query('SELECT slug FROM regions')->fetchAll(PDO::FETCH_COLUMN);
        $total = 0;

        foreach ($regions as $slug) {
            $region = $this->fetchJson($this->baseUrl . '/region/' . $slug);
            $pokedexes = $region['pokedexes'] ?? [];
            $primary = null;
            foreach ($pokedexes as $pd) {
                if ($pd['name'] === $slug) {
                    $primary = $pd;
                    break;
                }
            }
            $toProcess = $primary ? [$primary] : $pokedexes;

            foreach ($toProcess as $pdRef) {
                $pokedex = $this->fetchJson((string) $pdRef['url']);
                foreach ($pokedex['pokemon_entries'] as $entry) {
                    $speciesUrl = (string) ($entry['pokemon_species']['url'] ?? '');
                    if ($speciesUrl === '') {
                        continue;
                    }
                    $ids = $this->resolveSpeciesToPokemonIds($speciesUrl);
                    foreach ($ids as $pid) {
                        $insert->execute([':region' => $slug, ':pid' => $pid]);
                        $total++;
                    }
                }
            }
            echo "  Region {$slug} OK\n";
        }

        return $total;
    }

    /**
     * @return int[]
     */
    private function resolveSpeciesToPokemonIds(string $speciesUrl): array
    {
        $species = $this->fetchJson($speciesUrl);
        $ids = [];
        foreach ($species['varieties'] ?? [] as $variety) {
            $parts = explode('/', trim((string) $variety['pokemon']['url'], '/'));
            $id = (int) end($parts);
            if ($id > 0) {
                if (!empty($variety['is_default'])) {
                    return [$id];
                }
                $ids[] = $id;
            }
        }
        return $ids ? array_values(array_unique($ids)) : [];
    }

    public function syncEvolutions(): int
    {
        $this->pdo->exec('DELETE FROM evolution_relations');
        $this->pdo->exec('DELETE FROM evolution_members');
        $this->pdo->exec('DELETE FROM evolution_chains');

        $insChain = $this->pdo->prepare(
            'INSERT INTO evolution_chains (api_chain_id) VALUES (:api_id)'
        );
        $insMember = $this->pdo->prepare(
            'INSERT IGNORE INTO evolution_members (chain_id, pokemon_id, sort_order) VALUES (:cid, :pid, :ord)'
        );
        $insRel = $this->pdo->prepare(
            'INSERT IGNORE INTO evolution_relations (pokemon_id, related_pokemon_id) VALUES (:a, :b)'
        );

        $nameToId = [];
        $rows = $this->pdo->query('SELECT id, name FROM pokemon')->fetchAll();
        foreach ($rows as $r) {
            $nameToId[(string) $r['name']] = (int) $r['id'];
        }

        $total = 0;
        $url = $this->baseUrl . '/evolution-chain?limit=100';
        $order = 0;

        while ($url) {
            $page = $this->fetchJson($url);
            foreach ($page['results'] as $item) {
                $parts = explode('/', trim($item['url'], '/'));
                $apiChainId = (int) end($parts);
                $chainData = $this->fetchJson($item['url']);

                $insChain->execute([':api_id' => $apiChainId]);
                $chainId = (int) $this->pdo->lastInsertId();

                $speciesNames = [];
                $this->collectSpeciesNames($chainData['chain'], $speciesNames);

                $pokemonIds = [];
                foreach ($speciesNames as $speciesName) {
                    if (isset($nameToId[$speciesName])) {
                        $pokemonIds[] = $nameToId[$speciesName];
                    } else {
                        foreach ($nameToId as $name => $pid) {
                            if (str_starts_with($name, $speciesName . '-')) {
                                $pokemonIds[] = $pid;
                            }
                        }
                    }
                }
                $pokemonIds = array_values(array_unique($pokemonIds));

                foreach ($pokemonIds as $i => $pid) {
                    $insMember->execute([
                        ':cid' => $chainId,
                        ':pid' => $pid,
                        ':ord' => $i,
                    ]);
                }

                foreach ($pokemonIds as $a) {
                    foreach ($pokemonIds as $b) {
                        if ($a !== $b) {
                            $insRel->execute([':a' => $a, ':b' => $b]);
                        }
                    }
                }

                $order++;
                $total++;
            }
            $url = $page['next'] ?? null;
        }

        return $total;
    }

    private function collectSpeciesNames(?array $node, array &$names): void
    {
        if (!$node) {
            return;
        }
        $names[] = (string) $node['species']['name'];
        foreach ($node['evolves_to'] ?? [] as $child) {
            $this->collectSpeciesNames($child, $names);
        }
    }
}
