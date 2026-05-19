export class ThemeManager {
  static STORAGE_KEY = 'pokedex.theme';
  static THEMES = { LIGHT: 'light', DARK: 'dark' };

  constructor(toggleSelector = '#theme-toggle') {
    this.toggle = document.querySelector(toggleSelector);
    this.current = this.#load();
    this.#apply(this.current);

    if (this.toggle) {
      this.#updateButton();
      this.toggle.addEventListener('click', () => this.toggleTheme());
    }
  }

  toggleTheme() {
    this.current =
      this.current === ThemeManager.THEMES.DARK
        ? ThemeManager.THEMES.LIGHT
        : ThemeManager.THEMES.DARK;
    this.#apply(this.current);
    this.#save(this.current);
    this.#updateButton();
  }

  #load() {
    const saved = localStorage.getItem(ThemeManager.STORAGE_KEY);
    if (saved === ThemeManager.THEMES.DARK || saved === ThemeManager.THEMES.LIGHT) {
      return saved;
    }
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    return prefersDark ? ThemeManager.THEMES.DARK : ThemeManager.THEMES.LIGHT;
  }

  #save(theme) {
    localStorage.setItem(ThemeManager.STORAGE_KEY, theme);
  }

  #apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  #updateButton() {
    if (!this.toggle) return;
    const isDark = this.current === ThemeManager.THEMES.DARK;
    this.toggle.setAttribute('aria-pressed', String(isDark));
    this.toggle.title = isDark ? 'Passer en mode clair' : 'Passer en mode sombre';
  }
}
