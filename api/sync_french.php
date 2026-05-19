<?php
declare(strict_types=1);

/**
 * Met à jour les noms français depuis PokéAPI (espèce par espèce)
 * Usage : php api/sync_french.php
 */

spl_autoload_register(function (string $class): void {
    $file = __DIR__ . '/classes/' . $class . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

$config = require __DIR__ . '/config.php';

echo "=== Noms français (PokéAPI) ===\n\n";

try {
    Database::getInstance($config['db']);
    $svc = new PokemonFrenchNameService($config['pokeapi']['base_url']);
    $count = $svc->syncAll();
    $fixed = $svc->applyDisplayOverrides();
    echo "\nTermine ! {$count} noms mis à jour ({$fixed} corrections).\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Erreur : ' . $e->getMessage() . "\n");
    exit(1);
}
