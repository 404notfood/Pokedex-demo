export class FavoritesService {
  constructor(baseUrl = 'api/index.php') {
    this.baseUrl = baseUrl;
    this.ids = new Set();
  }

  #url(route) {
    return `${this.baseUrl}?route=${encodeURIComponent(route)}`;
  }

  async #request(route, method = 'GET', body = null) {
    const opts = {
      method,
      credentials: 'include',
      headers: { 'Accept': 'application/json' },
    };
    if (body) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(this.#url(route), opts);
    let payload = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
    if (!res.ok) {
      const err = new Error(payload?.error ?? `Erreur HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return payload?.data ?? null;
  }

  async loadAll() {
    const list = await this.#request('favorites', 'GET');
    this.ids = new Set((list ?? []).map((f) => Number(f.pokemon_id)));
    return this.ids;
  }

  isFavorite(pokemonId) {
    return this.ids.has(Number(pokemonId));
  }

  async add(pokemon) {
    await this.#request('favorites/add', 'POST', {
      pokemon_id: pokemon.id,
      pokemon_name: pokemon.name,
    });
    this.ids.add(pokemon.id);
  }

  async remove(pokemon) {
    await this.#request('favorites/remove', 'POST', {
      pokemon_id: pokemon.id,
    });
    this.ids.delete(pokemon.id);
  }

  async toggle(pokemon) {
    if (this.isFavorite(pokemon.id)) {
      await this.remove(pokemon);
      return false;
    }
    await this.add(pokemon);
    return true;
  }
}
