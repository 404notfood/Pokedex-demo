<?php
declare(strict_types=1);

/**
 * Sync Pokémon GO + Team Rocket uniquement (sans re-télécharger PokéAPI)
 * Usage : php api/sync_go.php
 */

spl_autoload_register(function (string $class): void {
    $file = __DIR__ . '/classes/' . $class . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

$config = require __DIR__ . '/config.php';

echo "=== Sync Pokemon GO + Team Rocket ===\n\n";

try {
    Database::getInstance($config['db']);
    $go = new GoSyncService();
    $goCount = $go->markGoPokemon();
    echo "  Pokemon GO : {$goCount}\n";

    $rocket = new RocketDataSeeder();
    $stats = $rocket->seed();
    echo "  Rocket     : {$stats['opponents']} adversaires\n";

    echo "\n--- Noms français ---\n";
    $fr = new PokemonFrenchNameService($config['pokeapi']['base_url']);
    $frCount = $fr->syncAll();
    echo "  Noms FR    : {$frCount}\n";
    $fixed = $fr->applyDisplayOverrides();
    echo "  Corrections: {$fixed}\n";

    echo "\nTermine !\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Erreur : ' . $e->getMessage() . "\n");
    exit(1);
}
