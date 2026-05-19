export class InfiniteScroll {
  /**
   * @param {string} sentinelSelector
   * @param {() => boolean} loadMore - retourne true s'il restait des elements
   */
  constructor(sentinelSelector, loadMore) {
    this.sentinel = document.querySelector(sentinelSelector);
    this.loadMore = loadMore;
    this.enabled = true;
    this.observer = null;

    if (this.sentinel && 'IntersectionObserver' in window) {
      this.observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && this.enabled) {
              Promise.resolve(this.loadMore?.()).then((hasMore) => {
                if (hasMore === false) {
                  this.disable();
                }
              });
            }
          }
        },
        { rootMargin: '200px' }
      );
      this.observer.observe(this.sentinel);
    }
  }

  enable() {
    this.enabled = true;
    if (this.sentinel) this.sentinel.classList.remove('hidden');
  }

  disable() {
    this.enabled = false;
    if (this.sentinel) this.sentinel.classList.add('hidden');
  }

  reset() {
    this.enable();
  }
}
