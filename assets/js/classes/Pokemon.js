export class Pokemon {
  static SPRITE_ART =
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';
  static SPRITE_DEFAULT =
    'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

  constructor({
    id,
    name,
    sprite,
    spriteHD,
    spriteShiny = null,
    spriteHDShiny = null,
    types = [],
    stats = [],
    height = 0,
    weight = 0,
    abilities = [],
    speciesId = null,
    loaded = false,
    displayNameOverride = null,
    baseHp = null,
  }) {
    this.id = id;
    this.name = name;
    this.displayNameOverride = displayNameOverride;
    this.sprite = sprite;
    this.spriteHD = spriteHD;
    this.spriteShiny = spriteShiny;
    this.spriteHDShiny = spriteHDShiny;
    this.types = types;
    this.stats = stats;
    this.baseHp = baseHp;
    this.height = height;
    this.weight = weight;
    this.abilities = abilities;
    this.speciesId = speciesId;
    this.loaded = loaded;
  }

  static spriteUrl(id, { hd = true, shiny = false } = {}) {
    if (shiny) {
      if (hd) return `${Pokemon.SPRITE_ART}/shiny/${id}.png`;
      return `${Pokemon.SPRITE_DEFAULT}/shiny/${id}.png`;
    }
    if (hd) return `${Pokemon.SPRITE_ART}/${id}.png`;
    return `${Pokemon.SPRITE_DEFAULT}/${id}.png`;
  }

  static fromListItem({ id, name }) {
    return new Pokemon({
      id,
      name,
      sprite: Pokemon.spriteUrl(id),
      spriteHD: Pokemon.spriteUrl(id),
      spriteShiny: Pokemon.spriteUrl(id, { shiny: true }),
      spriteHDShiny: Pokemon.spriteUrl(id, { hd: true, shiny: true }),
      types: [],
      stats: [],
      height: 0,
      weight: 0,
      abilities: [],
      loaded: false,
    });
  }

  static fromApi(raw) {
    const officialArt =
      raw.sprites?.other?.['official-artwork']?.front_default ?? null;
    const officialArtShiny =
      raw.sprites?.other?.['official-artwork']?.front_shiny ?? null;
    const fallbackSprite =
      raw.sprites?.front_default ?? Pokemon.spriteUrl(raw.id, { hd: false });
    const fallbackShiny =
      raw.sprites?.front_shiny ?? Pokemon.spriteUrl(raw.id, { hd: false, shiny: true });

    const speciesParts = raw.species?.url?.split('/').filter(Boolean) ?? [];
    const speciesId = speciesParts.length
      ? parseInt(speciesParts[speciesParts.length - 1], 10)
      : null;

    return new Pokemon({
      id: raw.id,
      name: raw.name,
      sprite: officialArt || fallbackSprite,
      spriteHD: officialArt || fallbackSprite,
      spriteShiny: officialArtShiny || fallbackShiny,
      spriteHDShiny:
        officialArtShiny ||
        Pokemon.spriteUrl(raw.id, { hd: true, shiny: true }),
      types: (raw.types ?? []).map((t) => t.type.name),
      stats: (raw.stats ?? []).map((s) => ({
        name: s.stat.name,
        value: s.base_stat,
      })),
      height: raw.height,
      weight: raw.weight,
      abilities: (raw.abilities ?? []).map((a) => a.ability.name),
      speciesId,
      loaded: true,
    });
  }

  mergeFrom(other) {
    this.sprite = other.sprite;
    this.spriteHD = other.spriteHD;
    this.spriteShiny = other.spriteShiny;
    this.spriteHDShiny = other.spriteHDShiny;
    this.types = other.types;
    this.stats = other.stats;
    this.height = other.height;
    this.weight = other.weight;
    this.abilities = other.abilities;
    this.speciesId = other.speciesId;
    this.loaded = true;
  }

  getDisplaySprite(shiny = false, hd = false) {
    if (shiny) {
      return hd
        ? this.spriteHDShiny || Pokemon.spriteUrl(this.id, { hd: true, shiny: true })
        : this.spriteShiny || Pokemon.spriteUrl(this.id, { shiny: true });
    }
    return hd ? this.spriteHD || this.sprite : this.sprite;
  }

  static fromDatabase(row) {
    let stats = Array.isArray(row.stats) ? row.stats : [];
    const baseHp = row.hp ?? null;

    if (baseHp != null && !stats.some((s) => s.name === 'hp')) {
      stats = [...stats, { name: 'hp', value: baseHp }];
    }

    return new Pokemon({
      id: row.id,
      name: row.name,
      displayNameOverride: row.display_name ?? null,
      sprite: row.sprite,
      spriteHD: row.sprite_hd ?? row.sprite,
      spriteShiny: row.sprite_shiny,
      spriteHDShiny: row.sprite_hd_shiny ?? row.sprite_shiny,
      types: row.types ?? [],
      stats,
      baseHp,
      height: row.height ?? 0,
      weight: row.weight ?? 0,
      abilities: row.abilities ?? [],
      speciesId: row.species_id ?? null,
      loaded: true,
    });
  }

  get displayName() {
    if (this.displayNameOverride) return this.displayNameOverride;
    return this.name
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  get displayId() {
    const digits = this.id > 999 ? 4 : 3;
    return '#' + String(this.id).padStart(digits, '0');
  }

  get primaryType() {
    return this.types[0] ?? 'normal';
  }

  get hp() {
    const hpStat = this.stats.find((s) => s.name === 'hp');
    if (hpStat?.value != null) return hpStat.value;
    if (this.baseHp != null) return this.baseHp;
    return '—';
  }

  get totalStats() {
    return this.stats.reduce((sum, s) => sum + (s.value ?? 0), 0);
  }

  get secondaryType() {
    return this.types[1] ?? null;
  }

  /** @returns {'common'|'rare'|'ultra'} */
  get rarityTier() {
    const hp = typeof this.hp === 'number' ? this.hp : 0;
    if (hp >= 100 || this.totalStats >= 680) return 'ultra';
    if (this.totalStats >= 530) return 'rare';
    return 'common';
  }

  statValue(name) {
    return this.stats.find((s) => s.name === name)?.value ?? null;
  }

  matchesName(query) {
    if (!query) return true;
    const q = query.toLowerCase().trim();
    const normalized = this.name.toLowerCase();
    const display = this.displayName.toLowerCase();
    return (
      normalized.includes(q) ||
      display.includes(q) ||
      q.includes(normalized) ||
      normalized.replace(/-/g, ' ').includes(q)
    );
  }

  hasType(type) {
    if (!type) return true;
    return this.types.includes(type);
  }
}
