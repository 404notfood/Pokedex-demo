<?php
declare(strict_types=1);

class PokemonRepository
{
    private PDO $pdo;

    public function __construct()
    {
        $this->pdo = Database::getInstance()->pdo();
    }

    public function countAll(): int
    {
        $stmt = $this->pdo->query('SELECT COUNT(*) FROM pokemon');
        return (int) $stmt->fetchColumn();
    }

    public function countRegionLinks(): int
    {
        $stmt = $this->pdo->query('SELECT COUNT(*) FROM region_pokemon');
        return (int) $stmt->fetchColumn();
    }

    public function findById(int $id): ?PokemonRecord
    {
        $stmt = $this->pdo->prepare('SELECT * FROM pokemon WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        return PokemonRecord::fromRow($row, $this->getTypesForPokemon($id));
    }

    /**
     * @return string[]
     */
    public function getTypesForPokemon(int $id): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT type_name FROM pokemon_types WHERE pokemon_id = :id ORDER BY slot ASC'
        );
        $stmt->execute([':id' => $id]);
        return array_column($stmt->fetchAll(), 'type_name');
    }

    /**
     * @param array{
     *   search?:string,
     *   type?:string,
     *   region?:string,
     *   sort?:string,
     *   offset?:int,
     *   limit?:int,
     *   evolution_search?:bool,
     *   favorite_ids?:int[],
     * } $filters
     * @return array{items:PokemonRecord[],total:int}
     */
    public function search(array $filters): array
    {
        $where = ['1=1'];
        $params = [];
        $joins = '';

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $like = '%' . $search . '%';
            if (!empty($filters['evolution_search'])) {
                $joins .= ' LEFT JOIN evolution_relations er ON er.pokemon_id = p.id
                            LEFT JOIN pokemon p2 ON p2.id = er.related_pokemon_id ';
                $where[] = '(p.name LIKE :q OR p.display_name LIKE :q2
                    OR p2.name LIKE :q3 OR p2.display_name LIKE :q4)';
                $params[':q'] = $like;
                $params[':q2'] = $like;
                $params[':q3'] = $like;
                $params[':q4'] = $like;
            } else {
                $where[] = '(p.name LIKE :q OR p.display_name LIKE :q2)';
                $params[':q'] = $like;
                $params[':q2'] = $like;
            }
        }

        $type = trim((string) ($filters['type'] ?? ''));
        if ($type !== '') {
            $joins .= ' INNER JOIN pokemon_types pt ON pt.pokemon_id = p.id AND pt.type_name = :type ';
            $params[':type'] = $type;
        }

        $region = trim((string) ($filters['region'] ?? ''));
        if ($region !== '') {
            $joins .= ' INNER JOIN region_pokemon rp ON rp.pokemon_id = p.id AND rp.region_slug = :region ';
            $params[':region'] = $region;
        }

        $favoriteIds = $filters['favorite_ids'] ?? [];
        if (!empty($favoriteIds)) {
            $placeholders = [];
            foreach ($favoriteIds as $i => $fid) {
                $key = ':fav' . $i;
                $placeholders[] = $key;
                $params[$key] = (int) $fid;
            }
            $where[] = 'p.id IN (' . implode(',', $placeholders) . ')';
        }

        $whereSql = implode(' AND ', $where);

        $countSql = "SELECT COUNT(DISTINCT p.id) FROM pokemon p {$joins} WHERE {$whereSql}";
        $countStmt = $this->pdo->prepare($countSql);
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $order = $this->buildOrderBy((string) ($filters['sort'] ?? 'id-asc'));
        $offset = max(0, (int) ($filters['offset'] ?? 0));
        $limit = min(100, max(1, (int) ($filters['limit'] ?? 24)));

        $sql = "SELECT DISTINCT p.* FROM pokemon p {$joins}
                WHERE {$whereSql} {$order} LIMIT :limit OFFSET :offset";
        $stmt = $this->pdo->prepare($sql);
        foreach ($params as $key => $value) {
            $stmt->bindValue($key, $value);
        }
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        $rows = $stmt->fetchAll();
        $items = [];
        foreach ($rows as $row) {
            $id = (int) $row['id'];
            $items[] = PokemonRecord::fromRow($row, $this->getTypesForPokemon($id));
        }

        return ['items' => $items, 'total' => $total];
    }

    private function buildOrderBy(string $sort): string
    {
        return match ($sort) {
            'id-desc'   => 'ORDER BY p.id DESC',
            'name-asc'  => 'ORDER BY p.display_name ASC',
            'name-desc' => 'ORDER BY p.display_name DESC',
            default     => 'ORDER BY p.id ASC',
        };
    }

    /**
     * @return array<int, array{id:int,name:string,display_name:string}>
     */
    public function getEvolutionLine(int $pokemonId): array
    {
        $stmt = $this->pdo->prepare(
            'SELECT p.id, p.name, p.display_name
             FROM evolution_members em
             INNER JOIN evolution_members em2 ON em2.chain_id = em.chain_id
             INNER JOIN pokemon p ON p.id = em2.pokemon_id
             WHERE em.pokemon_id = :id
             ORDER BY em2.sort_order ASC, p.id ASC'
        );
        $stmt->execute([':id' => $pokemonId]);
        $rows = $stmt->fetchAll();
        $out = [];
        foreach ($rows as $row) {
            $out[] = [
                'id'           => (int) $row['id'],
                'name'         => (string) $row['name'],
                'display_name' => (string) $row['display_name'],
            ];
        }
        return $out;
    }
}
