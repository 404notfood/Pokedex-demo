<?php
declare(strict_types=1);

class PokemonSlugResolver
{
    /** @var array<string, string> */
    private const ALIASES = [
        'alolan vulpix'        => 'vulpix-alola',
        'alolan ninetales'     => 'ninetales-alola',
        'alolan rattata'       => 'rattata-alola',
        'alolan raticate'      => 'raticate-alola',
        'alolan muk'           => 'muk-alola',
        'alolan marowak'       => 'marowak-alola',
        'alolan exeggutor'     => 'exeggutor-alola',
        'alolan sandshrew'     => 'sandshrew-alola',
        'alolan sandslash'     => 'sandslash-alola',
        'alolan diglett'       => 'diglett-alola',
        'alolan geodude'       => 'geodude-alola',
        'hisuian sneasel'      => 'sneasel-hisui',
        'galarian darmanitan'  => 'darmanitan-galar-standard',
        'landorus-incarnate'   => 'landorus-incarnate',
        'landorus'             => 'landorus-incarnate',
        'thundurus-incarnate'  => 'thundurus-incarnate',
        'mewtwo'               => 'mewtwo',
        'persian'              => 'persian',
    ];

    public static function resolve(string $input): string
    {
        $key = strtolower(trim($input));
        if (isset(self::ALIASES[$key])) {
            return self::ALIASES[$key];
        }
        return strtolower(str_replace([' ', '.', "'"], ['-', '', ''], $input));
    }
}
