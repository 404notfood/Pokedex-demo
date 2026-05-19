import { Pokemon } from './Pokemon.js';

export class ApiService {
  constructor(baseUrl = 'https://pokeapi.co/api/v2') {
    this.baseUrl = baseUrl;
    this.cache = new Map();
    this.typeIdsCache = new Map();
    this.regionIdsCache = new Map();
    this.speciesIdsCache = new Map();
    /** @type {Map<string, number[]>} */
    this.nameToIds = new Map();
  }

  setNameIndexFromList(pokemons) {
    this.nameToIds.clear();
    for (const p of pokemons) {
      const key = p.name.toLowerCase();
      if (!this.nameToIds.has(key)) {
        this.nameToIds.set(key, []);
      }
      this.nameToIds.get(key).push(p.id);
    }
  }

  #resolveIdsForSpecies(speciesName) {
    const key = speciesName.toLowerCase();
    const exact = this.nameToIds.get(key);
    if (exact?.length) return exact;

    const partial = [];
    for (const [name, ids] of this.nameToIds) {
      if (name === key || name.startsWith(`${key}-`)) {
        partial.push(...ids);
      }
    }
    return partial;
  }

  async fetchJson(url) {
    if (this.cache.has(url)) {
      return this.cache.get(url);
    }
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Erreur API (${res.status}) sur ${url}`);
    }
    const data = await res.json();
    this.cache.set(url, data);
    return data;
  }

  async fetchPokemonById(id) {
    const data = await this.fetchJson(`${this.baseUrl}/pokemon/${id}`);
    return Pokemon.fromApi(data);
  }

  async fetchAllList(onProgress) {
    const results = [];
    let url = `${this.baseUrl}/pokemon?limit=100`;
    let total = 0;

    while (url) {
      const data = await this.fetchJson(url);
      total = data.count;

      for (const item of data.results) {
        const parts = item.url.split('/').filter(Boolean);
        const id = parseInt(parts[parts.length - 1], 10);
        results.push(Pokemon.fromListItem({ id, name: item.name }));
      }

      if (typeof onProgress === 'function') {
        onProgress(results.length, total);
      }
      url = data.next;
    }

    return results;
  }

  async getPokemonIdsForType(type) {
    if (this.typeIdsCache.has(type)) {
      return this.typeIdsCache.get(type);
    }
    const data = await this.fetchJson(`${this.baseUrl}/type/${type}`);
    const ids = new Set(
      (data.pokemon ?? []).map((entry) => {
        const parts = entry.pokemon.url.split('/').filter(Boolean);
        return parseInt(parts[parts.length - 1], 10);
      })
    );
    this.typeIdsCache.set(type, ids);
    return ids;
  }

  /**
   * Résout une espèce → ID Pokémon via pokemon-species (varieties).
   */
  async #getPokemonIdsFromSpeciesUrl(speciesUrl) {
    if (this.speciesIdsCache.has(speciesUrl)) {
      return this.speciesIdsCache.get(speciesUrl);
    }

    const species = await this.fetchJson(speciesUrl);
    const ids = [];

    for (const variety of species.varieties ?? []) {
      const parts = variety.pokemon?.url?.split('/').filter(Boolean) ?? [];
      const id = parseInt(parts[parts.length - 1], 10);
      if (!Number.isFinite(id)) continue;

      if (variety.is_default) {
        ids.length = 0;
        ids.push(id);
        break;
      }
      ids.push(id);
    }

    if (!ids.length && species.name) {
      ids.push(...this.#resolveIdsForSpecies(species.name));
    }

    const unique = [...new Set(ids)];
    this.speciesIdsCache.set(speciesUrl, unique);
    return unique;
  }

  /**
   * Choisit le(s) Pokédex régional(aux) à utiliser.
   */
  #pickPokedexRefs(regionSlug, pokedexes) {
    if (!pokedexes?.length) return [];
    const exact = pokedexes.find((p) => p.name === regionSlug);
    if (exact) return [exact];
    return pokedexes;
  }

  async getPokemonIdsForRegion(regionSlug) {
    if (this.regionIdsCache.has(regionSlug)) {
      return this.regionIdsCache.get(regionSlug);
    }

    const region = await this.fetchJson(`${this.baseUrl}/region/${regionSlug}`);
    const ids = new Set();
    const pokedexRefs = this.#pickPokedexRefs(regionSlug, region.pokedexes ?? []);

    for (const pokedexRef of pokedexRefs) {
      const pokedex = await this.fetchJson(pokedexRef.url);
      for (const entry of pokedex.pokemon_entries ?? []) {
        const speciesUrl = entry.pokemon_species?.url;
        if (!speciesUrl) continue;

        const pokemonIds = await this.#getPokemonIdsFromSpeciesUrl(speciesUrl);
        for (const id of pokemonIds) {
          ids.add(id);
        }
      }
    }

    if (ids.size === 0) {
      throw new Error(`Aucun Pokémon résolu pour la région « ${regionSlug} ».`);
    }

    this.regionIdsCache.set(regionSlug, ids);
    return ids;
  }

  async ensureDetail(pokemon) {
    if (pokemon.loaded) return pokemon;
    const full = await this.fetchPokemonById(pokemon.id);
    pokemon.mergeFrom(full);
    return pokemon;
  }
}
