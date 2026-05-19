<?php
declare(strict_types=1);

class RocketController
{
    private RocketRepository $repo;

    public function __construct()
    {
        $this->repo = new RocketRepository();
    }

    public function list(): void
    {
        Response::success([
            'items' => $this->repo->list(
                isset($_GET['role']) ? (string) $_GET['role'] : null,
                isset($_GET['type']) ? (string) $_GET['type'] : null,
            ),
        ]);
    }

    public function detail(): void
    {
        $slug = trim((string) ($_GET['slug'] ?? ''));
        if ($slug === '') {
            Response::error('Slug manquant.', 422);
        }

        $detail = $this->repo->findBySlug($slug);
        if ($detail === null) {
            Response::error('Adversaire introuvable.', 404);
        }

        Response::success($detail);
    }

    public function giovanni(): void
    {
        $service = new GiovanniRotationService();
        Response::success($service->getCurrent());
    }

    public function refreshGiovanni(): void
    {
        $service = new GiovanniRotationService();
        Response::success($service->fetchAndUpdate());
    }
}
