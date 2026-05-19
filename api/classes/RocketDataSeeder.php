<?php
declare(strict_types=1);

class RocketDataSeeder
{
    private PDO $pdo;
    private string $dataFile;

    public function __construct(?string $dataFile = null)
    {
        $this->pdo = Database::getInstance()->pdo();
        $this->dataFile = $dataFile ?? dirname(__DIR__, 2) . '/data/rocket.json';
    }

    public function seed(): array
    {
        if (!is_file($this->dataFile)) {
            throw new RuntimeException('Fichier introuvable : ' . $this->dataFile);
        }

        $raw = file_get_contents($this->dataFile);
        $data = json_decode($raw ?: '', true);
        if (!is_array($data) || empty($data['opponents'])) {
            throw new RuntimeException('JSON Rocket invalide.');
        }

        $this->pdo->exec('DELETE FROM rocket_counters');
        $this->pdo->exec('DELETE FROM rocket_lineup_slots');
        $this->pdo->exec('DELETE FROM rocket_opponents');

        $insOpp = $this->pdo->prepare(
            'INSERT INTO rocket_opponents
             (slug, role, title, type_slug, gender, taunt_fr, tips_fr, weakness_types, sort_order)
             VALUES (:slug, :role, :title, :type, :gender, :taunt, :tips, :weak, :ord)'
        );
        $insSlot = $this->pdo->prepare(
            'INSERT INTO rocket_lineup_slots
             (opponent_id, lineup_index, slot, pokemon_name, pokemon_slug)
             VALUES (:oid, :lidx, :slot, :name, :slug)'
        );
        $insCounter = $this->pdo->prepare(
            'INSERT INTO rocket_counters
             (opponent_id, counter_name, counter_slug, counter_types, priority, note_fr)
             VALUES (:oid, :name, :slug, :types, :prio, :note)'
        );

        $count = 0;
        foreach ($data['opponents'] as $opp) {
            $weak = json_encode($opp['weakness_types'] ?? [], JSON_UNESCAPED_UNICODE);

            $insOpp->execute([
                ':slug'  => (string) $opp['slug'],
                ':role'  => (string) $opp['role'],
                ':title' => (string) $opp['title'],
                ':type'  => (string) ($opp['type'] ?? 'mixed'),
                ':gender'=> $opp['gender'] ?? null,
                ':taunt' => (string) ($opp['taunt_fr'] ?? ''),
                ':tips'  => $opp['tips_fr'] ?? null,
                ':weak'  => $weak,
                ':ord'   => (int) ($opp['sort_order'] ?? 0),
            ]);
            $oppId = (int) $this->pdo->lastInsertId();

            foreach ($opp['lineups'] ?? [] as $lidx => $lineup) {
                foreach ($lineup as $slot => $pokeName) {
                    $slug = PokemonSlugResolver::resolve((string) $pokeName);
                    $insSlot->execute([
                        ':oid'  => $oppId,
                        ':lidx' => (int) $lidx,
                        ':slot' => (int) $slot + 1,
                        ':name' => (string) $pokeName,
                        ':slug' => $slug,
                    ]);
                }
            }

            $prio = 1;
            foreach ($opp['counters'] ?? [] as $counter) {
                $types = json_encode($counter['types'] ?? [], JSON_UNESCAPED_UNICODE);
                $slug = (string) ($counter['slug'] ?? $this->nameToSlug((string) ($counter['name'] ?? '')));
                $insCounter->execute([
                    ':oid'   => $oppId,
                    ':name'  => (string) ($counter['name'] ?? $slug),
                    ':slug'  => $slug,
                    ':types' => $types,
                    ':prio'  => $prio++,
                    ':note'  => $counter['note'] ?? null,
                ]);
            }

            $count++;
        }

        return ['opponents' => $count];
    }

    private function nameToSlug(string $name): string
    {
        $n = strtolower(trim($name));
        $map = [
            'alolan vulpix' => 'vulpix-alola',
            'alolan ninetales' => 'ninetales-alola',
            'alolan rattata' => 'rattata-alola',
            'alolan raticate' => 'raticate-alola',
            'alolan muk' => 'muk-alola',
            'alolan marowak' => 'marowak-alola',
            'alolan exeggutor' => 'exeggutor-alola',
            'alolan sandshrew' => 'sandshrew-alola',
            'alolan sandslash' => 'sandslash-alola',
            'alolan diglett' => 'diglett-alola',
            'alolan geodude' => 'geodude-alola',
            'hisuian sneasel' => 'sneasel-hisui',
            'galarian darmanitan' => 'darmanitan-galar-standard',
            'darumacho de galar' => 'darmanitan-galar-standard',
        ];
        if (isset($map[$n])) {
            return $map[$n];
        }
        $slug = strtolower(str_replace([' ', '.', "'"], ['-', '', ''], $name));
        $stmt = $this->pdo->prepare('SELECT name FROM pokemon WHERE name = :s LIMIT 1');
        $stmt->execute([':s' => $slug]);
        if ($stmt->fetchColumn()) {
            return $slug;
        }
        return $slug;
    }
}
