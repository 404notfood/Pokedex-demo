import { GoApiService } from './GoApiService.js';
import { GoPokedexView } from './GoPokedexView.js';
import { RocketGuideView } from './RocketGuideView.js';
import { AuthService } from './AuthService.js';
import { ThemeManager } from './ThemeManager.js';
import { ShinyManager } from './ShinyManager.js';
import { Toast } from './Toast.js';

export class GoApp {
  constructor() {
    this.api = new GoApiService();
    this.auth = new AuthService();
    this.user = null;

    this.syncBanner = document.querySelector('#sync-banner');
    this.tabs = document.querySelectorAll('.app-nav-btn');
    this.panelGo = document.querySelector('#panel-go');
    this.panelRocket = document.querySelector('#panel-rocket');

    new ThemeManager('#theme-toggle');
    this.shiny = new ShinyManager('#shiny-toggle');
    this.shiny.onChange((enabled) => {
      Toast.info(enabled ? 'Mode chromatique activé' : 'Mode normal activé');
    });

    this.goView = new GoPokedexView({
      api: this.api,
      grid: document.querySelector('#go-grid'),
      stats: document.querySelector('#go-stats'),
      searchInput: document.querySelector('#go-search'),
      typeSelect: document.querySelector('#go-type-filter'),
      sortSelect: document.querySelector('#go-sort'),
      loadMoreBtn: document.querySelector('#go-load-more'),
      sentinel: document.querySelector('#go-sentinel'),
      onAuth: () => this.user,
      shinyManager: this.shiny,
    });

    this.rocketView = new RocketGuideView({
      api: this.api,
      listEl: document.querySelector('#rocket-list'),
      detailEl: document.querySelector('#rocket-detail'),
      roleSelect: document.querySelector('#rocket-role-filter'),
      typeSelect: document.querySelector('#rocket-type-filter'),
    });

    this.#bindTabs();
    this.#bindAuth();
  }

  async init() {
    try {
      this.user = await this.auth.me();
    } catch {
      this.user = null;
    }
    this.#renderAuth();

    try {
      const meta = await this.api.getMeta();
      if (!meta?.ready) {
        this.syncBanner?.classList.remove('hidden');
        return;
      }
      this.syncBanner?.classList.add('hidden');

      await this.goView.init();
      await this.rocketView.init();
    } catch (e) {
      console.error(e);
      Toast.error('Impossible de charger les données. Lance php api/sync_go.php');
    }
  }

  #bindTabs() {
    this.tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const id = tab.dataset.tab;
        this.tabs.forEach((t) => {
          t.classList.toggle('is-active', t === tab);
          t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        });
        this.panelGo?.classList.toggle('is-active', id === 'go');
        this.panelGo?.classList.toggle('hidden', id !== 'go');
        this.panelRocket?.classList.toggle('is-active', id === 'rocket');
        this.panelRocket?.classList.toggle('hidden', id !== 'rocket');
      });
    });
  }

  #bindAuth() {
    document.querySelector('#logout-btn')?.addEventListener('click', async () => {
      await this.auth.logout();
      window.location.reload();
    });
  }

  #renderAuth() {
    const loggedIn = !!this.user;
    document.querySelector('#logout-btn')?.classList.toggle('hidden', !loggedIn);
    document.querySelector('#auth-actions')?.classList.toggle('hidden', loggedIn);
    const box = document.querySelector('#user-info');
    if (box) {
      box.textContent = loggedIn ? this.user.username : 'Invité';
    }
  }
}
