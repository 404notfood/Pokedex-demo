<?php
declare(strict_types=1);

spl_autoload_register(function (string $class): void {
    $file = __DIR__ . '/classes/' . $class . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

$config = require __DIR__ . '/config.php';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

set_exception_handler(function (Throwable $e): void {
    error_log('[pokedex-api] ' . $e->getMessage());
    Response::error('Erreur serveur.', 500);
});

try {
    Database::getInstance($config['db']);
    Session::start($config['session']);
} catch (Throwable $e) {
    error_log('[pokedex-api] bootstrap: ' . $e->getMessage());
    Response::error('Impossible d\'initialiser le serveur.', 500);
}

$route  = (string) ($_GET['route'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

$body = [];
if (in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
    $raw = file_get_contents('php://input') ?: '';
    if ($raw !== '') {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            $body = $decoded;
        }
    }
    if (empty($body) && !empty($_POST)) {
        $body = $_POST;
    }
}

$authController       = new AuthController();
$favoritesController  = new FavoritesController();
$pokemonController    = new PokemonController();
$goController         = new GoController();
$rocketController     = new RocketController();

switch ($method . ' ' . $route) {
    case 'POST auth/register':
        $authController->register($body);
        break;

    case 'POST auth/login':
        $authController->login($body);
        break;

    case 'POST auth/logout':
        $authController->logout();
        break;

    case 'GET auth/me':
        $authController->me();
        break;

    case 'GET favorites':
        $favoritesController->list();
        break;

    case 'POST favorites/add':
        $favoritesController->add($body);
        break;

    case 'POST favorites/remove':
        $favoritesController->remove($body);
        break;

    case 'GET pokemon/meta':
        $pokemonController->meta();
        break;

    case 'GET pokemon/list':
        $pokemonController->list();
        break;

    case 'GET pokemon/detail':
        $pokemonController->detail();
        break;

    case 'GET pokemon/evolution':
        $pokemonController->evolutionLine();
        break;

    case 'GET go/meta':
        $goController->meta();
        break;

    case 'GET go/pokemon/list':
        $goController->list();
        break;

    case 'GET rocket/list':
        $rocketController->list();
        break;

    case 'GET rocket/detail':
        $rocketController->detail();
        break;

    case 'GET rocket/giovanni':
        $rocketController->giovanni();
        break;

    case 'POST rocket/giovanni/refresh':
        $rocketController->refreshGiovanni();
        break;

    default:
        Response::error('Route inconnue : ' . $method . ' ' . $route, 404);
}
