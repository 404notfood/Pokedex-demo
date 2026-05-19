<?php
declare(strict_types=1);

class GoPokemonRepository
{
    private PDO $pdo;

    public function __construct()
    {
        $this->pdo = Database::getInstance()->pdo();
    }

    public function countGo(): int
    {
        $stmt = $this->pdo->query('SELECT COUNT(*) FROM pokemon WHERE in_pokemon_go = 1');
        return (int) $stmt->fetchColumn();
    }

    /**
     * @return array{items:PokemonRecord[],total:int}
     */
    public function search(array $filters): array
    {
        $where = ['p.in_pokemon_go = 1'];
        $params = [];
        $joins = '';

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $like = '%' . $search . '%';
            $where[] = '(p.name LIKE :q OR p.display_name LIKE :q2)';
            $params[':q'] = $like;
            $params[':q2'] = $like;
        }

        $type = trim((string) ($filters['type'] ?? ''));
        if ($type !== '') {
            $joins .= ' INNER JOIN pokemon_types pt ON pt.pokemon_id = p.id AND pt.type_name = :type ';
            $params[':type'] = $type;
        }

        $whereSql = implode(' AND ', $where);
        $countSql = "SELECT COUNT(DISTINCT p.id) FROM pokemon p {$joins} WHERE {$whereSql}";
        $countStmt = $this->pdo->prepare($countSql);
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $order = match ((string) ($filters['sort'] ?? 'id-asc')) {
            'id-desc'   => 'ORDER BY p.id DESC',
            'name-asc'  => 'ORDER BY p.display_name ASC',
            'name-desc' => 'ORDER BY p.display_name DESC',
            default     => 'ORDER BY p.id ASC',
        };

        $offset = max(0, (int) ($filters['offset'] ?? 0));
        $limit = min(100, max(1, (int) ($filters['limit'] ?? 24)));

        $sql = "SELECT DISTINCT p.* FROM pokemon p {$joins}
                WHERE {$whereSql} {$order} LIMIT :limit OFFSET :offset";
        $stmt = $this->pdo->prepare($sql);
        foreach ($params as $k => $v) {
            $stmt->bindValue($k, $v);
        }
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        $repo = new PokemonRepository();
        $items = [];
        foreach ($stmt->fetchAll() as $row) {
            $id = (int) $row['id'];
            $items[] = PokemonRecord::fromRow($row, $repo->getTypesForPokemon($id));
        }

        return ['items' => $items, 'total' => $total];
    }

    public function findBySlug(string $slug): ?PokemonRecord
    {
        $stmt = $this->pdo->prepare(
            'SELECT * FROM pokemon WHERE name = :slug AND in_pokemon_go = 1 LIMIT 1'
        );
        $stmt->execute([':slug' => $slug]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        $id = (int) $row['id'];
        $repo = new PokemonRepository();
        return PokemonRecord::fromRow($row, $repo->getTypesForPokemon($id));
    }
}
