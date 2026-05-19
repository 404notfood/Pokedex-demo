import { TypeFilter } from './TypeFilter.js';

export class PokemonModal {
  #onKeydown = (e) => {
    if (e.key === 'Escape') this.close();
  };

  constructor(rootSelector = '#modal') {
    this.root = document.querySelector(rootSelector);
    if (!this.root) {
      throw new Error('Modal racine introuvable.');
    }
    this.content = this.root.querySelector('.modal-content');
    this.closeBtn = this.root.querySelector('.modal-close');
    this.onToggleFavorite = null;
    this.onEvolutionNavigate = null;
    this.currentPokemon = null;
    this.canFavorite = false;
    this.shiny = false;
    this.modalImg = null;

    this.closeBtn?.addEventListener('click', () => this.close());
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
  }

  setFavoriteToggler(fn) {
    this.onToggleFavorite = fn;
  }

  setEvolutionNavigator(fn) {
    this.onEvolutionNavigate = fn;
  }

  open(pokemon, isFavorite, canFavorite = true, shiny = false, evolutionLine = null) {
    this.currentPokemon = pokemon;
    this.canFavorite = canFavorite;
    this.shiny = shiny;
    this.#render(pokemon, isFavorite, canFavorite, evolutionLine);
    this.root.classList.add('open');
    this.root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    document.addEventListener('keydown', this.#onKeydown);
    this.closeBtn?.focus();
  }

  close() {
    this.root.classList.remove('open');
    this.root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', this.#onKeydown);
    this.currentPokemon = null;
    this.modalImg = null;
  }

  updateFavoriteState(isFav) {
    const btn = this.content.querySelector('.modal-fav');
    if (!btn) return;
    btn.textContent = isFav ? '\u2665 Retirer des favoris' : '\u2661 Ajouter aux favoris';
    btn.classList.toggle('is-favorite', isFav);
    btn.setAttribute(
      'aria-label',
      isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'
    );
  }

  setShiny(shiny) {
    this.shiny = shiny;
    if (this.modalImg && this.currentPokemon) {
      this.modalImg.src = this.currentPokemon.getDisplaySprite(shiny, true);
    }
    const wrap = this.content.querySelector('.modal-image');
    wrap?.classList.toggle('is-shiny', shiny);
  }

  #render(p, isFavorite, canFavorite, evolutionLine) {
    this.content.innerHTML = '';

    const header = document.createElement('header');
    header.className = `modal-header type-${p.primaryType}`;

    const titleWrap = document.createElement('div');
    titleWrap.className = 'modal-title-wrap';
    const title = document.createElement('h2');
    title.textContent = `${p.displayName} ${p.displayId}`;
    if (this.shiny) {
      const shinyTag = document.createElement('span');
      shinyTag.className = 'modal-shiny-tag';
      shinyTag.textContent = '✦ Chromatique';
      titleWrap.appendChild(shinyTag);
    }
    titleWrap.appendChild(title);
    header.appendChild(titleWrap);

    if (canFavorite) {
      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = 'modal-fav';
      favBtn.textContent = isFavorite
        ? '\u2665 Retirer des favoris'
        : '\u2661 Ajouter aux favoris';
      favBtn.classList.toggle('is-favorite', !!isFavorite);
      favBtn.addEventListener('click', () => this.onToggleFavorite?.(p));
      header.appendChild(favBtn);
    } else {
      const hint = document.createElement('p');
      hint.className = 'modal-guest-hint';
      hint.textContent = 'Connecte-toi pour sauvegarder ce Pokémon.';
      header.appendChild(hint);
    }

    const body = document.createElement('div');
    body.className = 'modal-body';

    const imgWrap = document.createElement('div');
    imgWrap.className = 'modal-image';
    if (this.shiny) imgWrap.classList.add('is-shiny');
    this.modalImg = document.createElement('img');
    this.modalImg.src = p.getDisplaySprite(this.shiny, true);
    this.modalImg.alt = p.displayName;
    imgWrap.appendChild(this.modalImg);

    const info = document.createElement('div');
    info.className = 'modal-info';

    const types = document.createElement('div');
    types.className = 'modal-types';
    types.append(this.#label('Types : '));
    for (const t of p.types) {
      const tag = document.createElement('span');
      tag.className = `type-tag type-${t}`;
      tag.textContent = TypeFilter.LABELS[t] ?? t;
      types.appendChild(tag);
    }

    if (evolutionLine && evolutionLine.length > 1) {
      const evoSection = document.createElement('div');
      evoSection.className = 'modal-evolutions';
      const evoTitle = document.createElement('h3');
      evoTitle.className = 'modal-evolutions-title';
      evoTitle.textContent = 'Lignée évolutive';
      evoSection.appendChild(evoTitle);

      const evoTrack = document.createElement('div');
      evoTrack.className = 'modal-evolutions-track';

      evolutionLine.forEach((member, index) => {
        if (index > 0) {
          const arrow = document.createElement('span');
          arrow.className = 'evo-arrow';
          arrow.textContent = '→';
          arrow.setAttribute('aria-hidden', 'true');
          evoTrack.appendChild(arrow);
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'evo-chip';
        if (member.id === p.id) btn.classList.add('is-current');
        btn.textContent = member.displayName;
        btn.title = member.displayName;
        btn.addEventListener('click', () => {
          if (member.id !== p.id) {
            this.onEvolutionNavigate?.(member.id);
          }
        });
        evoTrack.appendChild(btn);
      });

      evoSection.appendChild(evoTrack);
      info.appendChild(evoSection);
    }

    const meta = document.createElement('ul');
    meta.className = 'modal-meta';
    meta.appendChild(this.#metaItem('Taille', `${(p.height / 10).toFixed(1)} m`));
    meta.appendChild(this.#metaItem('Poids', `${(p.weight / 10).toFixed(1)} kg`));
    meta.appendChild(
      this.#metaItem('Capacités', p.abilities.join(', ') || '—')
    );

    const statsTitle = document.createElement('h3');
    statsTitle.className = 'modal-stats-title';
    statsTitle.textContent = 'Statistiques';

    const stats = document.createElement('ul');
    stats.className = 'modal-stats';
    for (const s of p.stats) {
      const li = document.createElement('li');
      const label = document.createElement('span');
      label.className = 'stat-label';
      label.textContent = this.#statLabel(s.name);

      const bar = document.createElement('div');
      bar.className = 'stat-bar';
      const fill = document.createElement('div');
      fill.className = 'stat-bar-fill';
      const pct = Math.min(100, Math.round((s.value / 200) * 100));
      fill.style.width = pct + '%';
      bar.appendChild(fill);

      const value = document.createElement('span');
      value.className = 'stat-value';
      value.textContent = String(s.value);

      li.appendChild(label);
      li.appendChild(bar);
      li.appendChild(value);
      stats.appendChild(li);
    }

    info.appendChild(types);
    info.appendChild(meta);
    info.appendChild(statsTitle);
    info.appendChild(stats);

    body.appendChild(imgWrap);
    body.appendChild(info);

    this.content.appendChild(header);
    this.content.appendChild(body);
  }

  #statLabel(name) {
    const labels = {
      hp: 'PV',
      attack: 'Attaque',
      defense: 'Défense',
      'special-attack': 'Att. Spé.',
      'special-defense': 'Déf. Spé.',
      speed: 'Vitesse',
    };
    return labels[name] ?? name;
  }

  #label(text) {
    const span = document.createElement('span');
    span.className = 'modal-label';
    span.textContent = text;
    return span;
  }

  #metaItem(label, value) {
    const li = document.createElement('li');
    const l = document.createElement('strong');
    l.textContent = label + ' : ';
    const v = document.createElement('span');
    v.textContent = value;
    li.appendChild(l);
    li.appendChild(v);
    return li;
  }
}
