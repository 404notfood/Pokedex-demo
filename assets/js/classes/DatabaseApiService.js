export class DatabaseApiService {
  constructor(baseUrl = 'api/index.php') {
    this.baseUrl = baseUrl;
  }

  #url(route, params = {}) {
    const qs = new URLSearchParams({ route, ...params });
    return `${this.baseUrl}?${qs.toString()}`;
  }

  async #request(route, params = {}, signal = null) {
    const res = await fetch(this.#url(route, params), {
      credentials: 'include',
      headers: { Accept: 'application/json' },
      signal,
    });
    let payload = null;
    try {
      payload = await res.json();
    } catch {
      payload = null;
    }
    if (!res.ok) {
      throw new Error(payload?.error ?? `Erreur HTTP ${res.status}`);
    }
    return payload?.data ?? null;
  }

  getMeta() {
    return this.#request('pokemon/meta');
  }

  searchList({
    search = '',
    type = '',
    region = '',
    sort = 'id-asc',
    offset = 0,
    limit = 24,
    evolutionSearch = false,
    favoritesOnly = false,
    signal = null,
  }) {
    const params = {
      sort,
      offset: String(offset),
      limit: String(limit),
      evolution_search: evolutionSearch ? '1' : '0',
      favorites_only: favoritesOnly ? '1' : '0',
    };
    if (search) params.search = search;
    if (type) params.type = type;
    if (region) params.region_slug = region;
    return this.#request('pokemon/list', params, signal);
  }

  getDetail(id) {
    return this.#request('pokemon/detail', { id: String(id) });
  }

  getEvolutionLine(id) {
    return this.#request('pokemon/evolution', { id: String(id) });
  }
}
