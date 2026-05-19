export class TypeFilter {
  static TYPES = [
    'normal', 'fire', 'water', 'electric', 'grass', 'ice',
    'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
    'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
  ];

  static LABELS = {
    normal: 'Normal',
    fire: 'Feu',
    water: 'Eau',
    electric: 'Électrik',
    grass: 'Plante',
    ice: 'Glace',
    fighting: 'Combat',
    poison: 'Poison',
    ground: 'Sol',
    flying: 'Vol',
    psychic: 'Psy',
    bug: 'Insecte',
    rock: 'Roche',
    ghost: 'Spectre',
    dragon: 'Dragon',
    dark: 'Ténèbres',
    steel: 'Acier',
    fairy: 'Fée',
  };

  constructor(selectSelector, onChange) {
    this.select = document.querySelector(selectSelector);
    this.onChange = onChange;
    this.value = '';

    this.#populate();

    if (this.select) {
      this.select.addEventListener('change', () => {
        this.value = this.select.value;
        this.onChange?.(this.value);
      });
    }
  }

  #populate() {
    if (!this.select) return;
    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'Tous les types';
    this.select.appendChild(defaultOpt);

    for (const t of TypeFilter.TYPES) {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = TypeFilter.LABELS[t] ?? t;
      this.select.appendChild(opt);
    }
  }

  apply(pokemons) {
    if (!this.value) return pokemons;
    return pokemons.filter((p) => p.hasType(this.value));
  }

  getValue() {
    return this.select?.value ?? this.value ?? '';
  }

  reset() {
    this.value = '';
    if (this.select) this.select.value = '';
  }
}
