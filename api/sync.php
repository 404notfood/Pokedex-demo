<?php
declare(strict_types=1);

/**
 * Synchronisation PokéAPI → MySQL
 * Usage : php api/sync.php
 * (depuis la racine du projet, avec Laragon / PHP en CLI)
 */

spl_autoload_register(function (string $class): void {
    $file = __DIR__ . '/classes/' . $class . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

$config = require __DIR__ . '/config.php';

echo "=== Synchronisation Pokédex → MySQL ===\n\n";

try {
    Database::getInstance($config['db']);
    $sync = new PokemonSyncService($config['pokeapi']['base_url']);
    $stats = $sync->syncAll();

    echo "\n--- Pokemon GO + Team Rocket ---\n";
    $go = new GoSyncService();
    $goCount = $go->markGoPokemon();
    echo "  Pokemon GO (dispo.) : {$goCount}\n";

    $rocket = new RocketDataSeeder();
    $rocketStats = $rocket->seed();
    echo "  Adversaires Rocket  : {$rocketStats['opponents']}\n";

    echo "\nTermine !\n";
    echo "  Pokemon    : {$stats['pokemon']}\n";
    echo "  Liaisons region : {$stats['regions']}\n";
    echo "  Chaines evol.   : {$stats['evolutions']}\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Erreur : ' . $e->getMessage() . "\n");
    exit(1);
}
