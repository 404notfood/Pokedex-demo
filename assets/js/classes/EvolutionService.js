export class EvolutionService {
  constructor(apiService) {
    this.api = apiService;
    /** @type {Map<string, number[]>} */
    this.nameToIds = new Map();
    /** @type {Map<number, Set<number>>} */
    this.relatedIds = new Map();
    /** @type {Map<number, {id:number, name:string, displayName:string}[]>} */
    this.chainLines = new Map();
    this.ready = false;
    /** @type {Map<number, import('./Pokemon.js').Pokemon>} */
    this.pokemonById = new Map();
  }

  setPokemonRegistry(pokemonById) {
    this.pokemonById = pokemonById;
  }

  registerPokemonList(list) {
    this.nameToIds.clear();
    for (const p of list) {
      const key = p.name.toLowerCase();
      if (!this.nameToIds.has(key)) {
        this.nameToIds.set(key, []);
      }
      this.nameToIds.get(key).push(p.id);
    }
  }

  async buildIndex() {
    let url = `${this.api.baseUrl}/evolution-chain?limit=100`;
    while (url) {
      const page = await this.api.fetchJson(url);
      for (const item of page.results) {
        try {
          const chain = await this.api.fetchJson(item.url);
          this.#processChain(chain);
        } catch (e) {
          console.warn('Chaîne évolutive ignorée', item.url, e);
        }
      }
      url = page.next;
    }
    this.ready = true;
  }

  #processChain(chainData) {
    const speciesNames = [];
    this.#walkChain(chainData.chain, (node) => {
      speciesNames.push(node.species.name);
    });

    const pokemonIds = new Set();
    for (const speciesName of speciesNames) {
      const ids = this.#resolveIdsForSpecies(speciesName);
      for (const id of ids) {
        pokemonIds.add(id);
      }
    }

    if (pokemonIds.size === 0) return;

    const idList = [...pokemonIds];
    const line = idList.map((id) => {
      const p = this.pokemonById.get(id);
      return {
        id,
        name: p?.name ?? String(id),
        displayName: p?.displayName ?? `#${id}`,
      };
    });

    line.sort((a, b) => a.id - b.id);

    for (const id of idList) {
      this.relatedIds.set(id, new Set(idList));
      this.chainLines.set(id, line);
    }
  }

  #walkChain(node, visit) {
    if (!node) return;
    visit(node);
    for (const next of node.evolves_to ?? []) {
      this.#walkChain(next, visit);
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

  matchesEvolutionSearch(pokemonId, query, pokemonById) {
    if (!this.ready || !query) return false;
    const related = this.relatedIds.get(pokemonId);
    if (!related) return false;
    const q = query.toLowerCase();
    for (const rid of related) {
      const p = pokemonById.get(rid);
      if (p?.matchesName(q)) return true;
    }
    return false;
  }

  getChainLine(pokemonId) {
    return this.chainLines.get(pokemonId) ?? null;
  }

  getRelatedIds(pokemonId) {
    return this.relatedIds.get(pokemonId) ?? null;
  }
}
