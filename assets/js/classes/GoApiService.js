export class GoApiService {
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
    return this.#request('go/meta');
  }

  listGoPokemon({ search = '', type = '', sort = 'id-asc', offset = 0, limit = 24, signal = null } = {}) {
    const params = { sort, offset: String(offset), limit: String(limit) };
    if (search) params.search = search;
    if (type) params.type = type;
    return this.#request('go/pokemon/list', params, signal);
  }

  listRocket({ role = '', type = '' } = {}) {
    const params = {};
    if (role) params.role = role;
    if (type) params.type = type;
    return this.#request('rocket/list', params);
  }

  getRocketDetail(slug) {
    return this.#request('rocket/detail', { slug });
  }

  getGiovanni() {
    return this.#request('rocket/giovanni');
  }
}
