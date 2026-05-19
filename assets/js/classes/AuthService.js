export class AuthService {
  constructor(baseUrl = 'api/index.php') {
    this.baseUrl = baseUrl;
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
      const message = payload?.error ?? `Erreur HTTP ${res.status}`;
      const err = new Error(message);
      err.status = res.status;
      err.details = payload?.details ?? null;
      throw err;
    }
    return payload?.data ?? null;
  }

  register({ username, email, password }) {
    return this.#request('auth/register', 'POST', { username, email, password });
  }

  login({ email, password }) {
    return this.#request('auth/login', 'POST', { email, password });
  }

  logout() {
    return this.#request('auth/logout', 'POST');
  }

  async me() {
    try {
      return await this.#request('auth/me', 'GET');
    } catch (e) {
      if (e.status === 401) return null;
      throw e;
    }
  }
}
