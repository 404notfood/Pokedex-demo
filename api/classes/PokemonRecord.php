<?php
declare(strict_types=1);

class PokemonRecord
{
    public function __construct(
        public int $id,
        public string $name,
        public string $displayName,
        public string $sprite,
        public string $spriteShiny,
        public string $spriteHd,
        public string $spriteHdShiny,
        public string $primaryType,
        public ?int $speciesId,
        public int $height,
        public int $weight,
        public int $hp,
        /** @var array<int, array{name:string,value:int}> */
        public array $stats,
        /** @var string[] */
        public array $abilities,
        /** @var string[] */
        public array $types,
    ) {}

    public static function fromRow(array $row, array $types = []): self
    {
        $stats = json_decode((string) ($row['stats'] ?? '[]'), true);
        $abilities = json_decode((string) ($row['abilities'] ?? '[]'), true);
        if (!is_array($stats)) {
            $stats = [];
        }
        if (!is_array($abilities)) {
            $abilities = [];
        }

        $name = (string) $row['name'];
        $display = (string) ($row['display_name'] ?? $name);

        return new self(
            (int) $row['id'],
            $name,
            $display,
            (string) ($row['sprite'] ?? ''),
            (string) ($row['sprite_shiny'] ?? ''),
            (string) ($row['sprite_hd'] ?? ''),
            (string) ($row['sprite_hd_shiny'] ?? ''),
            (string) ($row['primary_type'] ?? 'normal'),
            isset($row['species_id']) ? (int) $row['species_id'] : null,
            (int) ($row['height'] ?? 0),
            (int) ($row['weight'] ?? 0),
            (int) ($row['hp'] ?? 0),
            $stats,
            array_values(array_map('strval', $abilities)),
            $types,
        );
    }

    public function toArray(): array
    {
        return [
            'id'              => $this->id,
            'name'            => $this->name,
            'display_name'    => $this->displayName,
            'sprite'          => $this->sprite,
            'sprite_shiny'    => $this->spriteShiny,
            'sprite_hd'       => $this->spriteHd,
            'sprite_hd_shiny' => $this->spriteHdShiny,
            'primary_type'    => $this->primaryType,
            'species_id'      => $this->speciesId,
            'height'          => $this->height,
            'weight'          => $this->weight,
            'hp'              => $this->hp,
            'stats'           => $this->stats,
            'abilities'       => $this->abilities,
            'types'           => $this->types,
            'loaded'          => true,
        ];
    }
}
