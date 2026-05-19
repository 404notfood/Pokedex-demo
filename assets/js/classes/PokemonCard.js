import { TypeFilter } from './TypeFilter.js';
import { TcgCardEffects } from './TcgCardEffects.js';

const ATTACK_NAMES = {
  normal: 'Charge',
  fire: 'Brasier',
  water: 'Aqua Jet',
  electric: 'Éclair',
  grass: 'Tranch\'Herbe',
  ice: 'Laser Glace',
  fighting: 'Poing Boost',
  poison: 'Toxik',
  ground: 'Séisme',
  flying: 'Aéropique',
  psychic: 'Psyko',
  bug: 'Dard-Venin',
  rock: 'Lance-Roc',
  ghost: 'Ombre Nocturne',
  dragon: 'Draco-Choc',
  dark: 'Cruchase',
  steel: 'Queue de Fer',
  fairy: 'Éclat Féerique',
};

export class PokemonCard {
  /**
   * @param {import('./Pokemon.js').Pokemon} pokemon
   * @param {{
   *   isFavorite: boolean,
   *   canFavorite: boolean,
   *   shiny: boolean,
   *   onClick: (p: import('./Pokemon.js').Pokemon)=>void,
   *   onToggleFavorite: (p: import('./Pokemon.js').Pokemon)=>void,
   * }} handlers
   */
  constructor(pokemon, { isFavorite, canFavorite, shiny, onClick, onToggleFavorite }) {
    this.pokemon = pokemon;
    this.isFavorite = !!isFavorite;
    this.canFavorite = canFavorite !== false;
    this.shiny = !!shiny;
    this.onClick = onClick;
    this.onToggleFavorite = onToggleFavorite;
    this.element = null;
    this.favBtn = null;
    this.typesEl = null;
    this.hpEl = null;
    this.imgEl = null;
    this.shinyBadge = null;
    this.stageEl = null;
    this.pipsEl = null;
  }

  render() {
    const p = this.pokemon;
    const card = document.createElement('article');
    card.className = this.#buildCardClasses(p);
    card.dataset.id = String(p.id);
    card.dataset.rarity = p.rarityTier;
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Voir ${p.displayName}${this.shiny ? ' chromatique' : ''}`);

    if (p.secondaryType) {
      card.style.setProperty('--type-color-2', `var(--type-${p.secondaryType})`);
    }

    this.#appendHoloLayers(card, p);

    const inner = document.createElement('div');
    inner.className = 'tcg-inner';

    inner.appendChild(this.#buildTop(p));
    inner.appendChild(this.#buildArtFrame(p));
    inner.appendChild(this.#buildNamePlate(p));
    inner.appendChild(this.#buildAttacks(p));
    inner.appendChild(this.#buildFooter(p));

    card.appendChild(inner);

    const activate = () => this.onClick?.(p);
    card.addEventListener('click', activate);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate();
      }
    });

    this.element = card;
    TcgCardEffects.bind(card);
    return card;
  }

  #buildCardClasses(p) {
    const parts = [
      'tcg-card',
      `type-${p.primaryType}`,
      `rarity-${p.rarityTier}`,
    ];
    if (p.secondaryType) parts.push('is-dual-type');
    if (this.shiny) parts.push('is-shiny');
    return parts.join(' ');
  }

  #appendHoloLayers(card, p) {
    const holo = document.createElement('div');
    holo.className = 'tcg-holo';
    holo.setAttribute('aria-hidden', 'true');

    const sparkle = document.createElement('div');
    sparkle.className = 'tcg-holo-sparkle';
    sparkle.setAttribute('aria-hidden', 'true');

    const gloss = document.createElement('div');
    gloss.className = 'tcg-gloss';
    gloss.setAttribute('aria-hidden', 'true');

    card.appendChild(holo);
    card.appendChild(sparkle);
    card.appendChild(gloss);

    this.#applyHoloClasses(card, p);
  }

  #applyHoloClasses(card, p) {
    card.classList.remove('has-holo', 'holo-rare', 'holo-ultra', 'holo-shiny');
    if (this.shiny) {
      card.classList.add('has-holo', 'holo-shiny');
    } else if (p.rarityTier === 'ultra') {
      card.classList.add('has-holo', 'holo-ultra');
    } else if (p.rarityTier === 'rare') {
      card.classList.add('has-holo', 'holo-rare');
    }
  }

  #buildTop(p) {
    const top = document.createElement('div');
    top.className = 'tcg-top';

    this.stageEl = document.createElement('span');
    this.stageEl.className = 'tcg-stage';
    this.stageEl.textContent = this.#stageLabel(p);

    const hpWrap = document.createElement('div');
    hpWrap.className = 'tcg-hp';
    hpWrap.innerHTML = `
      <span class="tcg-hp-icon" aria-hidden="true"></span>
      <span class="tcg-hp-label">PV</span>
    `;
    this.hpEl = document.createElement('span');
    this.hpEl.className = 'tcg-hp-value';
    this.hpEl.textContent = String(p.hp);
    hpWrap.appendChild(this.hpEl);

    const setMark = document.createElement('span');
    setMark.className = 'tcg-set-mark';
    setMark.textContent = 'GO';
    setMark.title = 'Pokémon GO';

    top.appendChild(this.stageEl);
    top.appendChild(setMark);
    top.appendChild(hpWrap);
    return top;
  }

  #stageLabel(p) {
    if (this.shiny) return 'Shiny';
    if (p.rarityTier === 'ultra') return 'Ultra';
    if (p.rarityTier === 'rare') return 'Rare';
    return 'Basic';
  }

  #buildArtFrame(p) {
    const artFrame = document.createElement('div');
    artFrame.className = 'tcg-art-frame';

    if (this.shiny) {
      this.shinyBadge = document.createElement('span');
      this.shinyBadge.className = 'tcg-shiny-badge';
      this.shinyBadge.textContent = 'SHINY';
      artFrame.appendChild(this.shinyBadge);
    }

    if (p.secondaryType) {
      const dual = document.createElement('span');
      dual.className = 'tcg-dual-badge';
      dual.textContent = 'Bi-type';
      artFrame.appendChild(dual);
    }

    const art = document.createElement('div');
    art.className = 'tcg-art';

    const vignette = document.createElement('div');
    vignette.className = 'tcg-art-vignette';
    vignette.setAttribute('aria-hidden', 'true');

    this.imgEl = document.createElement('img');
    this.#setImageSrc();
    this.imgEl.alt = p.displayName;
    this.imgEl.loading = 'lazy';
    this.imgEl.addEventListener('error', () => {
      this.imgEl.src = PokemonCard.#fallbackSprite(p.id, this.shiny);
    });

    art.appendChild(vignette);
    art.appendChild(this.imgEl);

    const dex = document.createElement('span');
    dex.className = 'tcg-dex';
    dex.textContent = p.displayId;

    const rarityGem = document.createElement('span');
    rarityGem.className = `tcg-rarity-gem rarity-${p.rarityTier}`;
    rarityGem.setAttribute('aria-hidden', 'true');

    artFrame.appendChild(art);
    artFrame.appendChild(dex);
    artFrame.appendChild(rarityGem);
    return artFrame;
  }

  #buildNamePlate(p) {
    const namePlate = document.createElement('div');
    namePlate.className = 'tcg-name-plate';

    const name = document.createElement('h3');
    name.className = 'tcg-name';
    name.textContent = p.displayName;
    namePlate.appendChild(name);

    this.pipsEl = document.createElement('div');
    this.pipsEl.className = 'tcg-type-pips';
    this.#renderPips(p.types);
    namePlate.appendChild(this.pipsEl);

    if (this.canFavorite) {
      this.favBtn = document.createElement('button');
      this.favBtn.type = 'button';
      this.favBtn.className = 'tcg-fav';
      if (this.isFavorite) this.favBtn.classList.add('is-favorite');
      this.favBtn.setAttribute(
        'aria-label',
        this.isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'
      );
      this.favBtn.innerHTML = PokemonCard.#heartSvg(this.isFavorite);
      this.favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onToggleFavorite?.(this.pokemon);
      });
      namePlate.appendChild(this.favBtn);
    }

    return namePlate;
  }

  #buildAttacks(p) {
    const attacks = document.createElement('div');
    attacks.className = 'tcg-attacks';

    const main = this.#mainAttack(p);
    attacks.appendChild(this.#attackRow(main));

    if (p.rarityTier !== 'common' || p.secondaryType) {
      const secondary = this.#secondaryAttack(p, main);
      attacks.appendChild(this.#attackRow(secondary));
    }

    return attacks;
  }

  #mainAttack(p) {
    const atk = p.statValue('attack') ?? 50;
    const spa = p.statValue('special-attack') ?? 50;
    const physical = atk >= spa;
    const stat = physical ? atk : spa;
    const type = physical ? p.primaryType : (p.secondaryType ?? p.primaryType);
    const power = Math.max(10, Math.round(stat / 7) * 5);
    return {
      name: ATTACK_NAMES[type] ?? 'Impact',
      power,
      costs: [p.primaryType],
    };
  }

  #secondaryAttack(p, main) {
    const type = p.secondaryType ?? p.primaryType;
    const def = p.statValue('defense') ?? 50;
    const power = Math.max(10, Math.round(def / 9) * 5);
    return {
      name: type === p.primaryType ? 'Boost' : (ATTACK_NAMES[type] ?? 'Combo'),
      power: Math.min(power, main.power - 10),
      costs: p.secondaryType ? [p.primaryType, p.secondaryType] : ['normal'],
    };
  }

  #attackRow({ name, power, costs }) {
    const row = document.createElement('div');
    row.className = 'tcg-attack';

    const costWrap = document.createElement('div');
    costWrap.className = 'tcg-attack-cost';
    for (const t of costs.slice(0, 2)) {
      const orb = document.createElement('span');
      orb.className = `tcg-energy type-${t}`;
      orb.title = TypeFilter.LABELS[t] ?? t;
      costWrap.appendChild(orb);
    }

    const body = document.createElement('div');
    body.className = 'tcg-attack-body';
    body.innerHTML = `<span class="tcg-attack-name">${name}</span>`;

    const dmg = document.createElement('span');
    dmg.className = 'tcg-attack-dmg';
    dmg.textContent = String(power);
    body.appendChild(dmg);

    row.appendChild(costWrap);
    row.appendChild(body);
    return row;
  }

  #buildFooter(p) {
    const footer = document.createElement('div');
    footer.className = 'tcg-footer';

    this.typesEl = document.createElement('div');
    this.typesEl.className = 'tcg-types';
    this.#renderTypes();

    const meta = document.createElement('div');
    meta.className = 'tcg-card-meta';
    meta.innerHTML = `
      <span class="tcg-weakness">
        <span class="tcg-meta-label">Faib.</span>
        <span class="tcg-energy type-${this.#weaknessType(p.primaryType)} is-sm"></span>
      </span>
      <span class="tcg-retreat">
        <span class="tcg-meta-label">Retraite</span>
        ${this.#retreatOrbs(p)}
      </span>
    `;

    footer.appendChild(this.typesEl);
    footer.appendChild(meta);
    return footer;
  }

  #weaknessType(type) {
    const chart = {
      fire: 'water', water: 'electric', grass: 'fire', electric: 'ground',
      psychic: 'dark', dark: 'fighting', fighting: 'psychic', fairy: 'steel',
      dragon: 'fairy', steel: 'fire', rock: 'grass', ground: 'grass',
      flying: 'electric', poison: 'psychic', bug: 'fire', ghost: 'dark',
      ice: 'fighting', normal: 'fighting',
    };
    return chart[type] ?? 'fighting';
  }

  #retreatOrbs(p) {
    const cost = Math.min(4, Math.max(1, Math.round((p.totalStats || 300) / 180)));
    return Array.from({ length: cost }, () => '<span class="tcg-energy type-neutral is-sm"></span>').join('');
  }

  #renderPips(types) {
    if (!this.pipsEl) return;
    this.pipsEl.innerHTML = '';
    const list = types.length ? types : ['normal'];
    for (const t of list.slice(0, 2)) {
      const pip = document.createElement('span');
      pip.className = `tcg-type-pip type-${t}`;
      pip.title = TypeFilter.LABELS[t] ?? t;
      pip.setAttribute('aria-hidden', 'true');
      this.pipsEl.appendChild(pip);
    }
  }

  #setImageSrc() {
    if (!this.imgEl) return;
    this.imgEl.src = this.pokemon.getDisplaySprite(this.shiny, false);
  }

  static #fallbackSprite(id, shiny) {
    const base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
    return shiny ? `${base}/shiny/${id}.png` : `${base}/${id}.png`;
  }

  static #heartSvg(filled) {
    if (filled) {
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
    }
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  }

  #renderTypes() {
    if (!this.typesEl) return;
    this.typesEl.innerHTML = '';
    const types = this.pokemon.types;
    if (!types.length) {
      const pending = document.createElement('span');
      pending.className = 'tcg-type-pending';
      pending.textContent = '…';
      this.typesEl.appendChild(pending);
      return;
    }
    for (const t of types) {
      const tag = document.createElement('span');
      tag.className = `tcg-type type-tag type-${t}`;
      tag.textContent = TypeFilter.LABELS[t] ?? t;
      this.typesEl.appendChild(tag);
    }
  }

  #syncCardClasses(p) {
    this.element.className = this.#buildCardClasses(p);
    if (p.secondaryType) {
      this.element.style.setProperty('--type-color-2', `var(--type-${p.secondaryType})`);
    } else {
      this.element.style.removeProperty('--type-color-2');
    }
    this.element.dataset.rarity = p.rarityTier;
    this.#applyHoloClasses(this.element, p);
  }

  updateFromPokemon(pokemon) {
    this.pokemon = pokemon;
    if (!this.element) return;

    this.#syncCardClasses(pokemon);
    if (this.stageEl) this.stageEl.textContent = this.#stageLabel(pokemon);
    if (this.hpEl) this.hpEl.textContent = String(pokemon.hp);
    const dex = this.element.querySelector('.tcg-dex');
    if (dex) dex.textContent = pokemon.displayId;
    const gem = this.element.querySelector('.tcg-rarity-gem');
    if (gem) gem.className = `tcg-rarity-gem rarity-${pokemon.rarityTier}`;
    this.#renderPips(pokemon.types);
    this.#setImageSrc();
    this.#renderTypes();
  }

  setShiny(shiny) {
    this.shiny = !!shiny;
    if (!this.element) return;

    this.#syncCardClasses(this.pokemon);
    if (this.stageEl) this.stageEl.textContent = this.#stageLabel(this.pokemon);

    const artFrame = this.element.querySelector('.tcg-art-frame');
    if (this.shiny && !this.shinyBadge && artFrame) {
      this.shinyBadge = document.createElement('span');
      this.shinyBadge.className = 'tcg-shiny-badge';
      this.shinyBadge.textContent = 'SHINY';
      artFrame.prepend(this.shinyBadge);
    } else if (!this.shiny && this.shinyBadge) {
      this.shinyBadge.remove();
      this.shinyBadge = null;
    }
    this.#setImageSrc();
  }

  setFavorite(isFav) {
    this.isFavorite = !!isFav;
    if (!this.favBtn) return;
    this.favBtn.innerHTML = PokemonCard.#heartSvg(isFav);
    this.favBtn.classList.toggle('is-favorite', isFav);
    this.favBtn.setAttribute(
      'aria-label',
      isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'
    );
  }
}
