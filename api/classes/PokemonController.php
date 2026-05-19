<?php
declare(strict_types=1);

class PokemonController
{
    private PokemonRepository $repo;

    public function __construct()
    {
        $this->repo = new PokemonRepository();
    }

    public function meta(): void
    {
        $count = $this->repo->countAll();
        $regionLinks = $this->repo->countRegionLinks();
        Response::success([
            'count'          => $count,
            'synced'         => $count > 0,
            'regions_synced' => $regionLinks > 0,
        ]);
    }

    public function list(): void
    {
        $favoriteIds = [];
        if (!empty($_GET['favorites_only']) && $_GET['favorites_only'] === '1') {
            $userId = Session::requireAuth();
            $favs = Favorite::listByUser($userId);
            $favoriteIds = array_map(fn(Favorite $f) => $f->pokemonId, $favs);
            if (empty($favoriteIds)) {
                Response::success([
                    'items'  => [],
                    'total'  => 0,
                    'offset' => 0,
                    'limit'  => (int) ($_GET['limit'] ?? 24),
                ]);
            }
        }

        $region = (string) ($_GET['region_slug'] ?? $_GET['region'] ?? '');

        $result = $this->repo->search([
            'search'           => (string) ($_GET['search'] ?? ''),
            'type'             => (string) ($_GET['type'] ?? ''),
            'region'           => $region,
            'sort'             => (string) ($_GET['sort'] ?? 'id-asc'),
            'offset'           => (int) ($_GET['offset'] ?? 0),
            'limit'            => (int) ($_GET['limit'] ?? 24),
            'evolution_search' => ($_GET['evolution_search'] ?? '0') === '1',
            'favorite_ids'     => $favoriteIds,
        ]);

        $items = array_map(fn(PokemonRecord $p) => $p->toArray(), $result['items']);

        Response::success([
            'items'  => $items,
            'total'  => $result['total'],
            'offset' => (int) ($_GET['offset'] ?? 0),
            'limit'  => (int) ($_GET['limit'] ?? 24),
        ]);
    }

    public function detail(): void
    {
        $id = (int) ($_GET['id'] ?? 0);
        if ($id < 1) {
            Response::error('ID invalide.', 422);
        }
        $record = $this->repo->findById($id);
        if ($record === null) {
            Response::error('Pokemon introuvable.', 404);
        }
        Response::success($record->toArray());
    }

    public function evolutionLine(): void
    {
        $id = (int) ($_GET['id'] ?? 0);
        if ($id < 1) {
            Response::error('ID invalide.', 422);
        }
        $line = $this->repo->getEvolutionLine($id);
        Response::success($line);
    }
}
