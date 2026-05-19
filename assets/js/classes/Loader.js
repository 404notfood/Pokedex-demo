export class Loader {
  constructor(
    rootSelector = '#loader',
    labelSelector = '#loader-label',
    progressSelector = '#loader-progress'
  ) {
    this.root = document.querySelector(rootSelector);
    this.label = document.querySelector(labelSelector);
    this.progress = document.querySelector(progressSelector);
  }

  show(message = 'Chargement...') {
    if (!this.root) return;
    this.root.classList.remove('hidden');
    this.setMessage(message);
    this.setProgressPercent(0);
  }

  hide() {
    if (!this.root) return;
    this.root.classList.add('hidden');
  }

  setMessage(message) {
    if (this.label) {
      this.label.textContent = message;
    }
  }

  setProgress(done, total) {
    this.setMessage(`Chargement des Pokémon... ${done} / ${total}`);
    this.setProgressPercent(Math.round((done / total) * 100));
  }

  setProgressPercent(percent) {
    if (this.progress) {
      this.progress.style.width = `${percent}%`;
    }
  }
}
