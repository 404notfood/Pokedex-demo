export class ShinyManager {
  static STORAGE_KEY = 'pokedex.shiny';

  #listeners = new Set();

  constructor(toggleSelector = '#shiny-toggle') {
    this.toggle = document.querySelector(toggleSelector);
    this.enabled = localStorage.getItem(ShinyManager.STORAGE_KEY) === 'true';

    if (this.toggle) {
      this.toggle.checked = this.enabled;
      this.toggle.addEventListener('change', () => {
        this.enabled = this.toggle.checked;
        localStorage.setItem(ShinyManager.STORAGE_KEY, String(this.enabled));
        this.#notify();
      });
    }
  }

  onChange(fn) {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }

  #notify() {
    for (const fn of this.#listeners) {
      fn(this.enabled);
    }
  }

  isEnabled() {
    return this.enabled;
  }
}
