import { AuthService } from './classes/AuthService.js';
import { ThemeManager } from './classes/ThemeManager.js';

class RegisterPage {
  constructor() {
    this.auth = new AuthService();
    this.theme = new ThemeManager('#theme-toggle');
    this.form = document.querySelector('#register-form');
    this.errorBox = document.querySelector('#auth-error');
    this.submitBtn = this.form?.querySelector('button[type="submit"]');
  }

  init() {
    if (!this.form) return;
    this.form.addEventListener('submit', (e) => this.handleSubmit(e));
  }

  async handleSubmit(e) {
    e.preventDefault();
    this.#hideError();
    const data = new FormData(this.form);
    const username = String(data.get('username') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');

    if (!username || !email || !password) {
      this.#showError('Tous les champs sont obligatoires.');
      return;
    }
    if (password.length < 6) {
      this.#showError('Le mot de passe doit faire au moins 6 caractères.');
      return;
    }

    this.#setLoading(true);
    try {
      await this.auth.register({ username, email, password });
      sessionStorage.removeItem('pokedex.returnUrl');
      window.location.href = 'index.html';
    } catch (err) {
      const details = err.details
        ? Object.values(err.details).join(' ')
        : '';
      this.#showError([err.message, details].filter(Boolean).join(' '));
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
      this.submitBtn.textContent = loading ? 'Création…' : "S'inscrire";
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new RegisterPage().init();
});
