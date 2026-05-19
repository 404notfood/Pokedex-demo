import { AuthService } from './classes/AuthService.js';
import { ThemeManager } from './classes/ThemeManager.js';

class LoginPage {
  constructor() {
    this.auth = new AuthService();
    this.theme = new ThemeManager('#theme-toggle');
    this.form = document.querySelector('#login-form');
    this.errorBox = document.querySelector('#auth-error');
    this.submitBtn = this.form?.querySelector('button[type="submit"]');
  }

  init() {
    if (!this.form) return;
    this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    this.#checkExistingSession();
  }

  async #checkExistingSession() {
    try {
      const user = await this.auth.me();
      if (user) this.#redirectAfterAuth();
    } catch {}
  }

  #redirectAfterAuth() {
    const returnUrl = sessionStorage.getItem('pokedex.returnUrl');
    sessionStorage.removeItem('pokedex.returnUrl');
    if (
      returnUrl &&
      !returnUrl.includes('login') &&
      !returnUrl.includes('register')
    ) {
      window.location.href = returnUrl;
    } else {
      window.location.href = 'index.html';
    }
  }

  async handleSubmit(e) {
    e.preventDefault();
    this.#hideError();
    const data = new FormData(this.form);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    if (!email || !password) {
      this.#showError('Veuillez remplir tous les champs.');
      return;
    }
    this.#setLoading(true);
    try {
      await this.auth.login({ email, password });
      this.#redirectAfterAuth();
    } catch (err) {
      this.#showError(err.message || 'Connexion impossible.');
    } finally {
      this.#setLoading(false);
    }
  }

  #showError(msg) {
    if (!this.errorBox) return;
    this.errorBox.textContent = msg;
    this.errorBox.classList.remove('hidden');
  }

  #hideError() {
    this.errorBox?.classList.add('hidden');
  }

  #setLoading(loading) {
    if (this.submitBtn) {
      this.submitBtn.disabled = loading;
      this.submitBtn.textContent = loading ? 'Connexion…' : 'Se connecter';
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new LoginPage().init();
});
