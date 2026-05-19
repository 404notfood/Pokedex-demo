<?php
declare(strict_types=1);

/**
 * Copie ce fichier en config.php et adapte les valeurs à ton environnement.
 * config.php est ignoré par Git (.gitignore).
 */
return [
    'db' => [
        'host'     => '127.0.0.1',
        'port'     => 3306,
        'database' => '*******',
        'user'     => '*******',
        'password' => '*******',
        'charset'  => 'utf8mb4',
    ],
    'session' => [
        'name'     => 'pokedex_session',
        'lifetime' => 60 * 60 * 24 * 7,
    ],
    'pokeapi' => [
        'base_url' => 'https://pokeapi.co/api/v2',
    ],
];
