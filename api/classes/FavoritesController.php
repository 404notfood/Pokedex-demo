<?php
declare(strict_types=1);

class FavoritesController
{
    public function list(): void
    {
        $userId = Session::requireAuth();
        $favs = Favorite::listByUser($userId);
        $data = array_map(fn(Favorite $f) => $f->toArray(), $favs);
        Response::success($data);
    }

    public function add(array $body): void
    {
        $userId = Session::requireAuth();
        $pokemonId   = (int) ($body['pokemon_id'] ?? 0);
        $pokemonName = trim((string) ($body['pokemon_name'] ?? ''));

        if ($pokemonId < 1 || $pokemonId > 1025) {
            Response::error('Identifiant Pokemon invalide.', 422);
        }
        if ($pokemonName === '' || strlen($pokemonName) > 50) {
            Response::error('Nom Pokemon invalide.', 422);
        }

        $added = Favorite::add($userId, $pokemonId, $pokemonName);
        Response::success([
            'pokemon_id' => $pokemonId,
            'added'      => $added,
        ]);
    }

    public function remove(array $body): void
    {
        $userId = Session::requireAuth();
        $pokemonId = (int) ($body['pokemon_id'] ?? 0);

        if ($pokemonId < 1) {
            Response::error('Identifiant Pokemon invalide.', 422);
        }

        $removed = Favorite::remove($userId, $pokemonId);
        Response::success([
            'pokemon_id' => $pokemonId,
            'removed'    => $removed,
        ]);
    }
}
