export class TcgCardEffects {
  static bind(cardEl) {
    if (!cardEl || cardEl.dataset.tcgFx === '1') return;
    cardEl.dataset.tcgFx = '1';
    new TcgCardEffects(cardEl);
  }

  constructor(cardEl) {
    this.card = cardEl;
    this.inner = cardEl.querySelector('.tcg-inner');
    this.holo = cardEl.querySelector('.tcg-holo');
    this.raf = null;
    this.#bindTilt();
    this.#bindHolo();
  }

  #bindTilt() {
    this.card.addEventListener('mousemove', (e) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const rect = this.card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rotY = (x - 0.5) * 14;
      const rotX = (0.5 - y) * 12;

      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = requestAnimationFrame(() => {
        this.card.style.transform =
          `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-6px) scale(1.02)`;
        this.card.style.setProperty('--mx', `${x * 100}%`);
        this.card.style.setProperty('--my', `${y * 100}%`);
      });
    });

    this.card.addEventListener('mouseleave', () => {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.card.style.transform = '';
      this.card.style.setProperty('--mx', '50%');
      this.card.style.setProperty('--my', '50%');
    });
  }

  #bindHolo() {
    if (!this.holo) return;

    this.card.addEventListener('mousemove', (e) => {
      const rect = this.card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      this.holo.style.setProperty('--hx', `${x}%`);
      this.holo.style.setProperty('--hy', `${y}%`);
    });
  }
}
