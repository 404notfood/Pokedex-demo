import { DatabaseApiService } from './DatabaseApiService.js';
import { AuthService } from './AuthService.js';
import { FavoritesService } from './FavoritesService.js';
import { Loader } from './Loader.js';
import { Pokemon } from './Pokemon.js';
import { PokemonCard } from './PokemonCard.js';
import { PokemonModal } from './PokemonModal.js';
import { SearchFilter } from './SearchFilter.js';
import { TypeFilter } from './TypeFilter.js';
import { RegionFilter } from './RegionFilter.js';
import { Sorter } from './Sorter.js';
import { InfiniteScroll } from './InfiniteScroll.js';
import { ThemeManager } from './ThemeManager.js';
import { ShinyManager } from './ShinyManager.js';
import { Toast } from './Toast.js';

export class Pokedex {
  static PAGE_SIZE = 24;

  constructor() {
    this.dbApi = new DatabaseApiService();
    this.auth = new AuthService();
    this.favorites = new FavoritesService();

    this.loader = new Loader('#loader', '#loader-label', '#loader-progress');
    this.modal = new PokemonModal('#modal');
    this.theme = new ThemeManager('#theme-toggle');
    this.shiny = new ShinyManager('#shiny-toggle');

    this.grid = document.querySelector('#pokemon-grid');
    this.errorBox = document.querySelector('#error');
    this.emptyBox = document.querySelector('#empty');
    this.statsBox = document.querySelector('#stats-info');
    this.syncBanner = document.querySelector('#sync-banner');
    this.guestBanner = document.querySelector('#guest-banner');
    this.userBox = document.querySelector('#user-info');
    this.authActions = document.querySelector('#auth-actions');
    this.logoutBtn = document.querySelector('#logout-btn');
    this.favoritesOnlyToggle = document.querySelector('#favorites-only');
    this.favoritesOnlyLabel = document.querySelector('#favorites-only-label');
    this.resetFiltersBtn = document.querySelector('#reset-filters');
    this.evolutionSearchToggle = document.querySelector('#evolution-search');
    document.querySelector('#empty-reset')?.addEventListener('click', () => this.resetFilters());

    this.shiny.onChange(() => this.#onShinyModeChange());

    this.user = null;
    this.filtered = [];
    this.totalCount = 0;
    this.visibleCount = 0;
    this.cardsById = new Map();
    this.pokemonById = new Map();
    this.favoritesOnly = false;
    this.isLoadingMore = false;
    this.isFiltering = false;
    this.filterPending = false;
    this.pendingOverrides = {};
    this.dbReady = false;
    this.filterGeneration = 0;
    this.listAbort = null;

    this.search = new SearchFilter('#search-input', () => this.applyFilters());
    this.typeFilter = new TypeFilter('#type-filter', () => this.applyFilters());
    this.regionFilter = new RegionFilter('#region-filter', () => this.applyFilters());
    this.sorter = new Sorter('#sort-select', () => this.applyFilters());
    this.infinite = new InfiniteScroll('#sentinel', () => this.loadMore());

    this.modal.setFavoriteToggler((p) => this.toggleFavorite(p, true));
    this.modal.setEvolutionNavigator((id) => this.#navigateToPokemon(id));
    this.evolutionSearchToggle?.addEventListener('change', () => this.applyFilters());
    this.logoutBtn?.addEventListener('click', () => this.logout());
    this.favoritesOnlyToggle?.addEventListener('change', () => {
      if (!this.user) {
        this.favoritesOnlyToggle.checked = false;
        Toast.info('Connecte-toi pour filtrer tes favoris.');
        return;
      }
      this.favoritesOnly = !!this.favoritesOnlyToggle.checked;
      this.applyFilters();
    });
    this.resetFiltersBtn?.addEventListener('click', () => this.resetFilters());

    const loadMoreBtn = document.querySelector('#load-more');
    loadMoreBtn?.addEventListener('click', () => this.loadMore());
    this.loadMoreBtn = loadMoreBtn;
  }

  async init() {
    await this.#loadSession();
    this.#renderAuthUI();

    try {
      this.loader.show('Connexion à la base…');
      const meta = await this.dbApi.getMeta();

      if (!meta?.synced) {
        this.syncBanner?.classList.remove('hidden');
        this.#showError(
          'Base Pokémon vide. Lance la synchronisation : php api/sync.php'
        );
        return;
      }

      if (!meta?.regions_synced) {
        this.syncBanner?.classList.remove('hidden');
        this.syncBanner.querySelector('p').innerHTML =
          '<strong>Régions non synchronisées.</strong> Relance <code>php api/sync.php</code> pour remplir les filtres par région.';
      } else {
        this.syncBanner?.classList.add('hidden');
      }
      this.dbReady = true;

      if (this.user) {
        await this.favorites.loadAll().catch(() => null);
      }

      await this.applyFilters();
    } catch (e) {
      console.error(e);
      this.#showError('Impossible de joindre la base de données.');
      Toast.error('Erreur base de données. Vérifie MySQL et la synchronisation.');
    } finally {
      this.loader.hide();
    }
  }

  async #loadSession() {
    try {
      this.user = await this.auth.me();
    } catch (e) {
      console.error(e);
      this.user = null;
    }
  }

  #renderAuthUI() {
    const loggedIn = !!this.user;

    this.guestBanner?.classList.toggle('hidden', loggedIn);
    this.logoutBtn?.classList.toggle('hidden', !loggedIn);
    this.favoritesOnlyToggle && (this.favoritesOnlyToggle.disabled = !loggedIn);
    this.favoritesOnlyLabel?.classList.toggle('is-disabled', !loggedIn);

    if (this.authActions) {
      this.authActions.classList.toggle('hidden', loggedIn);
    }

    if (loggedIn && this.userBox) {
      this.userBox.textContent = this.user.username;
      this.userBox.title = this.user.email ?? '';
    } else if (this.userBox) {
      this.userBox.textContent = 'Invité';
      this.userBox.title = 'Parcours le Pokédex sans compte';
    }
  }

  async logout() {
    try {
      await this.auth.logout();
      Toast.info('Déconnexion réussie.');
    } catch (e) {
      console.error(e);
    } finally {
      window.location.reload();
    }
  }

  resetFilters() {
    this.search.reset();
    this.typeFilter.reset();
    this.regionFilter.reset();
    if (this.sorter.select) this.sorter.select.value = Sorter.MODES.ID_ASC;
    this.sorter.mode = Sorter.MODES.ID_ASC;
    this.favoritesOnly = false;
    if (this.favoritesOnlyToggle) this.favoritesOnlyToggle.checked = false;
    if (this.evolutionSearchToggle) this.evolutionSearchToggle.checked = true;
    this.applyFilters();
    Toast.info('Filtres réinitialisés.');
  }

  #buildQueryParams(offset = 0, overrides = {}) {
    return {
      search: overrides.search ?? this.search.value,
      type: overrides.type ?? this.typeFilter.getValue(),
      region: overrides.region ?? this.regionFilter.getValue(),
      sort: this.sorter.select?.value ?? this.sorter.mode,
      offset,
      limit: Pokedex.PAGE_SIZE,
      evolutionSearch: !!this.evolutionSearchToggle?.checked,
      favoritesOnly: this.favoritesOnly && !!this.user,
    };
  }

  #cancelListRequests() {
    this.listAbort?.abort();
    this.listAbort = null;
    this.isLoadingMore = false;
  }

  async applyFilters(overrides = {}) {
    if (!this.dbReady) return;
    if (this.isFiltering) {
      this.filterPending = true;
      this.pendingOverrides = { ...this.pendingOverrides, ...overrides };
      return;
    }
    this.isFiltering = true;
    this.#cancelListRequests();
    const generation = ++this.filterGeneration;
    const controller = new AbortController();
    this.listAbort = controller;
    this.loader.show('Recherche en base…');

    try {
      const data = await this.dbApi.searchList({
        ...this.#buildQueryParams(0, overrides),
        signal: controller.signal,
      });

      if (generation !== this.filterGeneration) return;

      this.filtered = (data?.items ?? []).map((row) => Pokemon.fromDatabase(row));
      this.totalCount = data?.total ?? 0;
      this.visibleCount = this.filtered.length;

      this.cardsById.clear();
      this.pokemonById.clear();
      for (const p of this.filtered) {
        this.pokemonById.set(p.id, p);
      }

      if (this.grid) this.grid.innerHTML = '';
      this.#renderCards(this.filtered, 0);
      this.infinite.reset();
      this.#updateStats();
      this.#updateEmptyAndLoadMore();
    } catch (e) {
      if (e.name === 'AbortError') return;
      console.error(e);
      Toast.error(e.message || 'Erreur lors du filtrage.');
    } finally {
      if (this.listAbort === controller) {
        this.listAbort = null;
      }
      this.loader.hide();
      this.isFiltering = false;
      if (this.filterPending) {
        this.filterPending = false;
        const pending = this.pendingOverrides ?? {};
        this.pendingOverrides = {};
        await this.applyFilters(pending);
      }
    }
  }

  async loadMore() {
    if (!this.dbReady || this.isLoadingMore || this.isFiltering) return false;
    if (this.visibleCount >= this.totalCount) {
      this.#updateEmptyAndLoadMore();
      this.infinite.disable();
      return false;
    }

    this.isLoadingMore = true;
    const generation = this.filterGeneration;
    const controller = new AbortController();
    this.listAbort = controller;

    try {
      const data = await this.dbApi.searchList({
        ...this.#buildQueryParams(this.visibleCount),
        signal: controller.signal,
      });

      if (generation !== this.filterGeneration) return false;

      const items = (data?.items ?? []).map((row) => Pokemon.fromDatabase(row));
      this.totalCount = data?.total ?? this.totalCount;
      this.filtered.push(...items);
      this.visibleCount += items.length;

      for (const p of items) {
        this.pokemonById.set(p.id, p);
      }

      this.#renderCards(items, this.visibleCount - items.length);
      this.#updateStats();
      this.#updateEmptyAndLoadMore();
      return this.visibleCount < this.totalCount;
    } catch (e) {
      if (e.name === 'AbortError') return false;
      console.error(e);
      Toast.error('Impossible de charger la suite.');
      return false;
    } finally {
      if (this.listAbort === controller) {
        this.listAbort = null;
      }
      this.isLoadingMore = false;
    }
  }

  #renderCards(pokemons, startIndex) {
    const fragment = document.createDocumentFragment();
    pokemons.forEach((p, i) => {
      const card = new PokemonCard(p, {
        isFavorite: this.user ? this.favorites.isFavorite(p.id) : false,
        canFavorite: !!this.user,
        shiny: this.shiny.isEnabled(),
        onClick: (pokemon) => this.openDetail(pokemon),
        onToggleFavorite: (pokemon) => this.toggleFavorite(pokemon, false),
      });
      const el = card.render();
      el.style.animationDelay = `${((startIndex + i) % Pokedex.PAGE_SIZE) * 40}ms`;
      fragment.appendChild(el);
      this.cardsById.set(p.id, card);
    });
    this.grid?.appendChild(fragment);
  }

  #updateStats() {
    if (!this.statsBox) return;
    const regionSlug = this.regionFilter.getValue();
    const regionPart = regionSlug ? ` · ${this.#regionLabel(regionSlug)}` : '';
    this.statsBox.textContent =
      `${this.visibleCount} affichés · ${this.totalCount} résultat(s)${regionPart}`;
  }

  #regionLabel(slug) {
    const found = RegionFilter.REGIONS.find((r) => r.slug === slug);
    return found?.label ?? slug;
  }

  #updateEmptyAndLoadMore() {
    const empty = this.totalCount === 0;
    this.emptyBox?.classList.toggle('hidden', !empty);
    const allShown = this.visibleCount >= this.totalCount;
    if (this.loadMoreBtn) {
      this.loadMoreBtn.classList.toggle('hidden', allShown || empty);
    }
  }

  async openDetail(pokemon) {
    let p = pokemon;
    if (!p.loaded) {
      try {
        const row = await this.dbApi.getDetail(pokemon.id);
        p = Pokemon.fromDatabase(row);
        this.pokemonById.set(p.id, p);
      } catch (e) {
        console.error(e);
        Toast.error('Impossible de charger les détails.');
        return;
      }
    }

    let evolutionLine = null;
    try {
      evolutionLine = await this.dbApi.getEvolutionLine(p.id);
    } catch (e) {
      console.warn('Lignée évolutive indisponible', e);
    }

    const isFav = this.user ? this.favorites.isFavorite(p.id) : false;
    this.modal.open(p, isFav, !!this.user, this.shiny.isEnabled(), evolutionLine);
  }

  async #navigateToPokemon(id) {
    let pokemon = this.pokemonById.get(id);
    if (!pokemon) {
      try {
        const row = await this.dbApi.getDetail(id);
        pokemon = Pokemon.fromDatabase(row);
        this.pokemonById.set(id, pokemon);
      } catch (e) {
        Toast.error('Pokémon introuvable.');
        return;
      }
    }
    await this.openDetail(pokemon);
  }

  #onShinyModeChange() {
    const enabled = this.shiny.isEnabled();
    for (const card of this.cardsById.values()) {
      card.setShiny(enabled);
    }
    if (this.modal.currentPokemon) {
      this.modal.setShiny(enabled);
    }
    Toast.info(enabled ? 'Mode chromatique activé ✦' : 'Mode normal activé');
  }

  async toggleFavorite(pokemon, fromModal) {
    if (!this.user) {
      this.#promptLogin('Connecte-toi pour enregistrer tes favoris.');
      return;
    }
    try {
      const isNow = await this.favorites.toggle(pokemon);
      const card = this.cardsById.get(pokemon.id);
      card?.setFavorite(isNow);
      if (fromModal || this.modal.currentPokemon?.id === pokemon.id) {
        this.modal.updateFavoriteState(isNow);
      }
      Toast.success(
        isNow
          ? `${pokemon.displayName} ajouté aux favoris.`
          : `${pokemon.displayName} retiré des favoris.`
      );
      if (this.favoritesOnly) {
        this.applyFilters();
      }
    } catch (e) {
      console.error(e);
      Toast.error('Impossible de mettre à jour les favoris.');
    }
  }

  #promptLogin(message) {
    Toast.info(message);
    sessionStorage.setItem(
      'pokedex.returnUrl',
      window.location.pathname + window.location.search
    );
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 800);
  }

  #showError(message) {
    if (!this.errorBox) return;
    this.errorBox.textContent = message;
    this.errorBox.classList.remove('hidden');
  }
}
