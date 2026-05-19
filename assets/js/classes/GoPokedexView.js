import { Pokemon } from './Pokemon.js';
import { PokemonCard } from './PokemonCard.js';
import { TypeFilter } from './TypeFilter.js';
import { InfiniteScroll } from './InfiniteScroll.js';

export class GoPokedexView {
  static PAGE_SIZE = 24;

  constructor({ api, grid, stats, searchInput, typeSelect, sortSelect, loadMoreBtn, sentinel, onAuth, shinyManager }) {
    this.api = api;
    this.grid = grid;
    this.stats = stats;
    this.searchInput = searchInput;
    this.typeFilter = new TypeFilter('#go-type-filter', () => this.applyFilters());
    this.sortSelect = sortSelect;
    this.loadMoreBtn = loadMoreBtn;
    this.onAuth = onAuth;
    this.shinyManager = shinyManager;

    this.items = [];
    this.total = 0;
    this.visible = 0;
    this.isLoading = false;
    this.isFiltering = false;
    this.generation = 0;
    this.abort = null;
    this.cardsById = new Map();

    this.infinite = sentinel
      ? new InfiniteScroll(`#${sentinel.id}`, () => this.loadMore())
      : null;

    searchInput?.addEventListener('input', () => {
      clearTimeout(this._debounce);
      this._debounce = setTimeout(() => this.applyFilters(), 300);
    });
    typeSelect?.addEventListener('change', () => this.applyFilters());
    sortSelect?.addEventListener('change', () => this.applyFilters());
    loadMoreBtn?.addEventListener('click', () => this.loadMore());

    shinyManager?.onChange(() => this.refreshShiny());
  }

  async init() {
    await this.applyFilters();
  }

  refreshShiny() {
    const enabled = this.shinyManager?.isEnabled() ?? false;
    for (const card of this.cardsById.values()) {
      card.setShiny(enabled);
    }
    this.#updateStatsLine();
  }

  #params(offset = 0) {
    return {
      search: this.searchInput?.value.trim() ?? '',
      type: this.typeFilter.select?.value ?? '',
      sort: this.sortSelect?.value ?? 'id-asc',
      offset,
      limit: GoPokedexView.PAGE_SIZE,
    };
  }

  async applyFilters() {
    if (this.isFiltering) return;
    this.isFiltering = true;
    this.abort?.abort();
    const gen = ++this.generation;
    const controller = new AbortController();
    this.abort = controller;

    try {
      const data = await this.api.listGoPokemon({ ...this.#params(0), signal: controller.signal });
      if (gen !== this.generation) return;

      this.items = (data?.items ?? []).map((r) => Pokemon.fromDatabase(r));
      this.total = data?.total ?? 0;
      this.visible = this.items.length;
      this.#render(true);
    } catch (e) {
      if (e.name !== 'AbortError') console.error(e);
    } finally {
      this.isFiltering = false;
    }
  }

  async loadMore() {
    if (this.isLoading || this.isFiltering || this.visible >= this.total) return false;
    this.isLoading = true;
    const gen = this.generation;

    try {
      const data = await this.api.listGoPokemon(this.#params(this.visible));
      if (gen !== this.generation) return false;

      const batch = (data?.items ?? []).map((r) => Pokemon.fromDatabase(r));
      this.items.push(...batch);
      this.visible += batch.length;
      this.total = data?.total ?? this.total;
      this.#render(false);
      return this.visible < this.total;
    } catch (e) {
      console.error(e);
      return false;
    } finally {
      this.isLoading = false;
    }
  }

  #render(clear) {
    if (!this.grid) return;
    if (clear) {
      this.grid.innerHTML = '';
      this.cardsById.clear();
    }

    const start = clear ? 0 : this.grid.children.length;
    const fragment = document.createDocumentFragment();
    const user = this.onAuth?.();
    const shiny = this.shinyManager?.isEnabled() ?? false;

    for (let i = start; i < this.items.length; i++) {
      const p = this.items[i];
      const card = new PokemonCard(p, {
        isFavorite: false,
        canFavorite: !!user,
        shiny,
        onClick: () => {},
        onToggleFavorite: () => {},
      });
      const el = card.render();
      fragment.appendChild(el);
      this.cardsById.set(p.id, card);
    }
    this.grid.appendChild(fragment);

    this.#updateStatsLine();
    this.loadMoreBtn?.classList.toggle('hidden', this.visible >= this.total);
    this.infinite?.reset();
  }

  #updateStatsLine() {
    if (!this.stats) return;
    const shiny = this.shinyManager?.isEnabled() ? ' · mode chromatique' : '';
    this.stats.textContent = `${this.visible} affichés · ${this.total} Pokémon GO${shiny}`;
  }
}
