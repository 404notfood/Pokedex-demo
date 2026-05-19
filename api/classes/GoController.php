<?php
declare(strict_types=1);

class GoController
{
    private GoPokemonRepository $repo;

    public function __construct()
    {
        $this->repo = new GoPokemonRepository();
    }

    public function meta(): void
    {
        $goCount = $this->repo->countGo();
        $rocketRepo = new RocketRepository();
        Response::success([
            'go_count'      => $goCount,
            'rocket_count'  => $rocketRepo->countAll(),
            'ready'         => $goCount > 0,
        ]);
    }

    public function list(): void
    {
        $result = $this->repo->search([
            'search' => (string) ($_GET['search'] ?? ''),
            'type'   => (string) ($_GET['type'] ?? ''),
            'sort'   => (string) ($_GET['sort'] ?? 'id-asc'),
            'offset' => (int) ($_GET['offset'] ?? 0),
            'limit'  => (int) ($_GET['limit'] ?? 24),
        ]);

        $items = array_map(fn(PokemonRecord $p) => $p->toArray(), $result['items']);

        Response::success([
            'items'  => $items,
            'total'  => $result['total'],
            'offset' => (int) ($_GET['offset'] ?? 0),
            'limit'  => (int) ($_GET['limit'] ?? 24),
        ]);
    }
}
