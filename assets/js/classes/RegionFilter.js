export class RegionFilter {
  static REGIONS = [
    { slug: 'kanto', label: 'Kanto' },
    { slug: 'johto', label: 'Johto' },
    { slug: 'hoenn', label: 'Hoenn' },
    { slug: 'sinnoh', label: 'Sinnoh' },
    { slug: 'unova', label: 'Unova' },
    { slug: 'kalos', label: 'Kalos' },
    { slug: 'alola', label: 'Alola' },
    { slug: 'galar', label: 'Galar' },
    { slug: 'hisui', label: 'Hisui' },
    { slug: 'paldea', label: 'Paldea' },
  ];

  constructor(selectSelector, onChange) {
    this.select = document.querySelector(selectSelector);
    this.onChange = onChange;
    this.value = '';

    this.#populate();

    if (this.select) {
      const emit = () => {
        this.value = this.select.value;
        this.onChange?.(this.getValue());
      };
      this.select.addEventListener('change', emit);
      this.select.addEventListener('input', emit);
    }
  }

  #populate() {
    if (!this.select) return;

    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'Toutes les régions';
    this.select.appendChild(defaultOpt);

    for (const { slug, label } of RegionFilter.REGIONS) {
      const opt = document.createElement('option');
      opt.value = slug;
      opt.textContent = label;
      this.select.appendChild(opt);
    }
  }

  getValue() {
    return this.select?.value ?? this.value ?? '';
  }

  reset() {
    this.value = '';
    if (this.select) this.select.value = '';
  }
}
