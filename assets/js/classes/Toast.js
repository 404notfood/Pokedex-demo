export class Toast {
  static #container = null;

  static #ensureContainer() {
    if (!Toast.#container) {
      Toast.#container = document.createElement('div');
      Toast.#container.id = 'toast-container';
      Toast.#container.setAttribute('aria-live', 'polite');
      document.body.appendChild(Toast.#container);
    }
    return Toast.#container;
  }

  static show(message, type = 'info', duration = 4000) {
    const container = Toast.#ensureContainer();
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.setAttribute('role', 'alert');
    el.textContent = message;
    container.appendChild(el);

    requestAnimationFrame(() => el.classList.add('toast-visible'));

    const remove = () => {
      el.classList.remove('toast-visible');
      setTimeout(() => el.remove(), 300);
    };

    const timer = setTimeout(remove, duration);
    el.addEventListener('click', () => {
      clearTimeout(timer);
      remove();
    });
  }

  static success(message) {
    Toast.show(message, 'success');
  }

  static error(message) {
    Toast.show(message, 'error', 6000);
  }

  static info(message) {
    Toast.show(message, 'info');
  }
}
