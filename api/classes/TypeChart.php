<?php
declare(strict_types=1);

/**
 * Table des types Pokémon (efficacité attaque → défense).
 */
class TypeChart
{
    /** @var array<string, array<string, float>> attack -> [defense => multiplier] */
    private const CHART = [
        'normal'   => ['rock' => 0.5, 'ghost' => 0.0, 'steel' => 0.5],
        'fire'     => ['fire' => 0.5, 'water' => 0.5, 'grass' => 2.0, 'ice' => 2.0, 'bug' => 2.0, 'rock' => 0.5, 'dragon' => 0.5, 'steel' => 2.0],
        'water'    => ['fire' => 2.0, 'water' => 0.5, 'grass' => 0.5, 'ground' => 2.0, 'rock' => 2.0, 'dragon' => 0.5],
        'electric' => ['water' => 2.0, 'electric' => 0.5, 'grass' => 0.5, 'ground' => 0.0, 'flying' => 2.0, 'dragon' => 0.5],
        'grass'    => ['fire' => 0.5, 'water' => 2.0, 'grass' => 0.5, 'poison' => 0.5, 'ground' => 2.0, 'flying' => 0.5, 'bug' => 0.5, 'rock' => 2.0, 'dragon' => 0.5, 'steel' => 0.5],
        'ice'      => ['fire' => 0.5, 'water' => 0.5, 'grass' => 2.0, 'ice' => 0.5, 'ground' => 2.0, 'flying' => 2.0, 'dragon' => 2.0, 'steel' => 0.5],
        'fighting' => ['normal' => 2.0, 'ice' => 2.0, 'poison' => 0.5, 'flying' => 0.5, 'psychic' => 0.5, 'bug' => 0.5, 'rock' => 2.0, 'ghost' => 0.0, 'dark' => 2.0, 'steel' => 2.0, 'fairy' => 0.5],
        'poison'   => ['grass' => 2.0, 'poison' => 0.5, 'ground' => 0.5, 'rock' => 0.5, 'ghost' => 0.5, 'steel' => 0.0, 'fairy' => 2.0],
        'ground'   => ['fire' => 2.0, 'electric' => 2.0, 'grass' => 0.5, 'poison' => 2.0, 'flying' => 0.0, 'bug' => 0.5, 'rock' => 2.0, 'steel' => 2.0],
        'flying'   => ['electric' => 0.5, 'grass' => 2.0, 'fighting' => 2.0, 'bug' => 2.0, 'rock' => 0.5, 'steel' => 0.5],
        'psychic'  => ['fighting' => 2.0, 'poison' => 2.0, 'psychic' => 0.5, 'dark' => 0.0, 'steel' => 0.5],
        'bug'      => ['fire' => 0.5, 'grass' => 2.0, 'fighting' => 0.5, 'poison' => 0.5, 'flying' => 0.5, 'psychic' => 2.0, 'ghost' => 0.5, 'dark' => 2.0, 'steel' => 0.5, 'fairy' => 0.5],
        'rock'     => ['fire' => 2.0, 'ice' => 2.0, 'fighting' => 0.5, 'ground' => 0.5, 'flying' => 2.0, 'bug' => 2.0, 'steel' => 0.5],
        'ghost'    => ['normal' => 0.0, 'psychic' => 2.0, 'ghost' => 2.0, 'dark' => 0.5],
        'dragon'   => ['dragon' => 2.0, 'steel' => 0.5, 'fairy' => 0.0],
        'dark'     => ['fighting' => 0.5, 'psychic' => 2.0, 'ghost' => 2.0, 'dark' => 0.5, 'fairy' => 0.5],
        'steel'    => ['fire' => 0.5, 'water' => 0.5, 'electric' => 0.5, 'ice' => 2.0, 'rock' => 2.0, 'steel' => 0.5, 'fairy' => 2.0],
        'fairy'    => ['fire' => 0.5, 'fighting' => 2.0, 'poison' => 0.5, 'dragon' => 2.0, 'dark' => 2.0, 'steel' => 0.5],
    ];

    private const ALL_TYPES = [
        'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
        'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
    ];

    /**
     * @param string[] $defenderTypes
     * @return array<string, float> attacking type => multiplier (>= 2)
     */
    public static function weaknessMultipliers(array $defenderTypes): array
    {
        if (empty($defenderTypes)) {
            return ['fighting' => 2.0];
        }

        $scores = [];
        foreach (self::ALL_TYPES as $attack) {
            $mult = 1.0;
            foreach ($defenderTypes as $def) {
                $mult *= self::CHART[$attack][$def] ?? 1.0;
            }
            if ($mult >= 2.0) {
                $scores[$attack] = $mult;
            }
        }

        arsort($scores);
        return $scores;
    }

    public static function labelFr(string $type): string
    {
        return match ($type) {
            'normal'   => 'Normal',
            'fire'     => 'Feu',
            'water'    => 'Eau',
            'electric' => 'Électrik',
            'grass'    => 'Plante',
            'ice'      => 'Glace',
            'fighting' => 'Combat',
            'poison'   => 'Poison',
            'ground'   => 'Sol',
            'flying'   => 'Vol',
            'psychic'  => 'Psy',
            'bug'      => 'Insecte',
            'rock'     => 'Roche',
            'ghost'    => 'Spectre',
            'dragon'   => 'Dragon',
            'dark'     => 'Ténèbres',
            'steel'    => 'Acier',
            'fairy'    => 'Fée',
            default    => ucfirst($type),
        };
    }
}
