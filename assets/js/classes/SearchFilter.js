export class SearchFilter {
  #timer = null;
  #debounceMs;

  constructor(inputSelector, onChange, debounceMs = 300) {
    this.input = document.querySelector(inputSelector);
    this.onChange = onChange;
    this.value = '';
    this.#debounceMs = debounceMs;

    if (this.input) {
      this.input.addEventListener('input', () => {
        this.value = this.input.value.trim();
        clearTimeout(this.#timer);
        this.#timer = setTimeout(() => this.onChange?.(this.value), this.#debounceMs);
      });
    }
  }

  /**
   * @param {import('./Pokemon.js').Pokemon[]} pokemons
   * @param {{
   *   includeEvolutions?: boolean,
   *   evolutionService?: import('./EvolutionService.js').EvolutionService,
   *   pokemonById?: Map<number, import('./Pokemon.js').Pokemon>,
   * }} options
   */
  apply(pokemons, options = {}) {
    if (!this.value) return pokemons;
    const q = this.value;
    const { includeEvolutions, evolutionService, pokemonById } = options;

    return pokemons.filter((p) => {
      if (p.matchesName(q)) return true;
      if (includeEvolutions && evolutionService && pokemonById) {
        return evolutionService.matchesEvolutionSearch(p.id, q, pokemonById);
      }
      return false;
    });
  }

  reset() {
    this.value = '';
    if (this.input) this.input.value = '';
  }
}
