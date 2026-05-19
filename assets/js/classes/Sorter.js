export class Sorter {
  static MODES = {
    ID_ASC: 'id-asc',
    ID_DESC: 'id-desc',
    NAME_ASC: 'name-asc',
    NAME_DESC: 'name-desc',
  };

  constructor(selectSelector, onChange) {
    this.select = document.querySelector(selectSelector);
    this.onChange = onChange;
    this.mode = Sorter.MODES.ID_ASC;

    if (this.select) {
      this.select.addEventListener('change', () => {
        this.mode = this.select.value;
        this.onChange?.(this.mode);
      });
    }
  }

  apply(pokemons) {
    const arr = [...pokemons];
    switch (this.mode) {
      case Sorter.MODES.ID_DESC:
        return arr.sort((a, b) => b.id - a.id);
      case Sorter.MODES.NAME_ASC:
        return arr.sort((a, b) => a.name.localeCompare(b.name));
      case Sorter.MODES.NAME_DESC:
        return arr.sort((a, b) => b.name.localeCompare(a.name));
      case Sorter.MODES.ID_ASC:
      default:
        return arr.sort((a, b) => a.id - b.id);
    }
  }
}
