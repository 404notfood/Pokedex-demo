<?php
declare(strict_types=1);

/**
 * Charge / tente de mettre à jour la rotation Giovanni
 * Usage : php api/sync_giovanni.php
 */

spl_autoload_register(function (string $class): void {
    $file = __DIR__ . '/classes/' . $class . '.php';
    if (is_file($file)) {
        require_once $file;
    }
});

$config = require __DIR__ . '/config.php';

echo "=== Rotation Giovanni ===\n\n";

try {
    Database::getInstance($config['db']);
    $svc = new GiovanniRotationService();
    $result = $svc->fetchAndUpdate();

    if (!empty($result['updated'])) {
        echo "  Mis à jour depuis le web.\n";
        echo '  Slot 3 : ' . ($result['slot3']['slug'] ?? '?') . "\n";
    } else {
        echo '  ' . ($result['message'] ?? 'Fichier local utilisé.') . "\n";
        $current = $svc->getCurrent();
        if (!empty($current['slot3']['display_name'])) {
            echo '  Actuel : ' . $current['slot3']['display_name'] . "\n";
            echo '  Depuis : ' . ($current['updated_at'] ?? '?') . "\n";
        }
    }
    echo "\nModifie data/giovanni.json si la rotation a changé.\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Erreur : ' . $e->getMessage() . "\n");
    exit(1);
}
