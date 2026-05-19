import { TypeFilter } from './TypeFilter.js';

const ROLE_LABELS = {
  grunt: 'Sbire',
  leader: 'Leader',
  boss: 'Boss',
  decoy: 'Leurre',
};

const TYPE_LABELS = TypeFilter.LABELS;

export class RocketGuideView {
  constructor({ api, listEl, detailEl, roleSelect, typeSelect }) {
    this.api = api;
    this.listEl = listEl;
    this.detailEl = detailEl;
    this.roleSelect = roleSelect;
    this.typeSelect = typeSelect;
    this.opponents = [];
    this.selectedSlug = null;

    this.#populateTypeFilter();
    roleSelect?.addEventListener('change', () => this.loadList());
    typeSelect?.addEventListener('change', () => this.loadList());
  }

  #populateTypeFilter() {
    if (!this.typeSelect) return;
    this.typeSelect.innerHTML = '<option value="">Tous</option>';
    const types = [
      'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
      'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy', 'mixed',
    ];
    for (const t of types) {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = t === 'mixed' ? 'Mixte' : (TYPE_LABELS[t] ?? t);
      this.typeSelect.appendChild(opt);
    }
  }

  async init() {
    await this.loadList();
  }

  async loadList() {
    const role = this.roleSelect?.value ?? '';
    const type = this.typeSelect?.value ?? '';

    try {
      const data = await this.api.listRocket({ role, type });
      this.opponents = data?.items ?? [];
      this.#renderList();
      if (this.opponents.length && !this.selectedSlug) {
        await this.select(this.opponents[0].slug);
      }
    } catch (e) {
      console.error(e);
      if (this.listEl) {
        this.listEl.innerHTML = '<p class="rocket-error">Impossible de charger les adversaires.</p>';
      }
    }
  }

  #renderList() {
    if (!this.listEl) return;
    this.listEl.innerHTML = '';

    for (const opp of this.opponents) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rocket-list-item' + (opp.slug === this.selectedSlug ? ' is-active' : '');
      btn.innerHTML = `
        <span class="rocket-list-role">${ROLE_LABELS[opp.role] ?? opp.role}</span>
        <span class="rocket-list-title">${opp.title}</span>
        <span class="rocket-list-meta">${this.#typeLabel(opp.type)} · « ${opp.taunt} »</span>
      `;
      btn.addEventListener('click', () => this.select(opp.slug));
      this.listEl.appendChild(btn);
    }
  }

  async select(slug) {
    this.selectedSlug = slug;
    this.#renderList();

    try {
      const detail = await this.api.getRocketDetail(slug);
      this.#renderDetail(detail);
    } catch (e) {
      console.error(e);
    }
  }

  #renderDetail(d) {
    if (!this.detailEl || !d) return;

    const isElite = d.role === 'leader' || d.role === 'boss';
    const giovanniHtml = d.giovanni?.available ? this.#renderGiovanniBanner(d.giovanni) : '';

    const weaknesses = (d.weaknesses ?? [])
      .map((t) => `<span class="type-badge type-${t}">${this.#typeLabel(t)}</span>`)
      .join('');

    const lineupsHtml = !isElite
      ? (d.lineups ?? [])
          .map(
            (lineup, i) => `
          <div class="rocket-block">
            <p class="rocket-block-title">Équipe ${d.lineups.length > 1 ? i + 1 : ''}</p>
            <div class="lineup-row">${this.#renderPokeRow(lineup)}</div>
          </div>`
          )
          .join('')
      : '';

    let countersSection = '';
    if (isElite) {
      const blocks =
        d.slug === 'boss-giovanni'
          ? d.giovanni?.pokemon_counters ?? []
          : d.pokemon_counters ?? [];
      countersSection = `
        <section class="rocket-block">
          <h3 class="rocket-block-title">Contres par Pokémon adverse</h3>
          <p class="rocket-block-desc">Meilleurs attaquants GO selon les types de chaque membre de l'équipe.</p>
          ${blocks.map((b) => this.#renderPokemonCounterBlock(b)).join('')}
        </section>`;
    } else {
      countersSection = `
        <section class="rocket-block">
          <h3 class="rocket-block-title">Contres recommandés</h3>
          <div class="counter-list">${this.#renderCounterList(d.counters ?? [], 10)}</div>
        </section>`;
    }

    this.detailEl.innerHTML = `
      ${giovanniHtml}
      <header class="rocket-hero">
        <span class="rocket-hero-label">${ROLE_LABELS[d.role] ?? d.role}</span>
        <h2>${d.title}</h2>
        <p class="rocket-hero-quote">« ${d.taunt} »</p>
        ${weaknesses ? `<div class="rocket-hero-types"><span>Faiblesses :</span> ${weaknesses}</div>` : ''}
      </header>
      ${d.tips ? `<p class="rocket-tip">${d.tips}</p>` : ''}
      ${lineupsHtml ? `<section class="rocket-block"><h3 class="rocket-block-title">Équipes possibles</h3>${lineupsHtml}</section>` : ''}
      ${countersSection}
    `;
  }

  #renderGiovanniBanner(g) {
    const slot3 = g.slot3;
    const slot2Names = (g.slot2 ?? []).map((p) => p.display_name).join(' · ');

    return `
      <section class="giovanni-block">
        <div class="giovanni-block-head">
          <h3>Rotation Giovanni</h3>
          <span class="giovanni-block-date">${g.updated_at ?? ''}${g.event ? ` · ${g.event}` : ''}</span>
        </div>
        <div class="giovanni-slots">
          <div class="giovanni-slot">
            <span class="giovanni-slot-label">Slot 1</span>
            <img src="${g.slot1?.sprite || ''}" alt="" loading="lazy" />
            <strong>${g.slot1?.display_name ?? 'Persian'}</strong>
            <span class="giovanni-slot-tag">Ombre</span>
          </div>
          <div class="giovanni-slot">
            <span class="giovanni-slot-label">Slot 2</span>
            <p class="giovanni-slot-vars">${slot2Names || 'Variable'}</p>
          </div>
          <div class="giovanni-slot is-boss">
            <span class="giovanni-slot-label">Boss</span>
            <img src="${slot3?.sprite || ''}" alt="" loading="lazy" />
            <strong>${slot3?.display_name ?? '?'}</strong>
            <span class="giovanni-slot-tag">Légendaire Ombre</span>
          </div>
        </div>
        ${g.note ? `<p class="rocket-tip" style="margin-top:16px;margin-bottom:0">${g.note}</p>` : ''}
      </section>`;
  }

  #renderPokemonCounterBlock(block) {
    const types = (block.types ?? [])
      .map((t) => `<span class="type-badge type-${t}">${this.#typeLabel(t)}</span>`)
      .join('');
    const weak = (block.weaknesses ?? [])
      .slice(0, 3)
      .map((w) => `×${w.multiplier} ${w.label}`)
      .join(' · ');

    return `
      <article class="matchup">
        <div class="matchup-head">
          <img src="${block.sprite || ''}" alt="" loading="lazy" />
          <div class="matchup-head-info">
            <h4>${block.display_name}</h4>
            <div class="matchup-types">${types}</div>
            ${weak ? `<p class="matchup-weak">${weak}</p>` : ''}
          </div>
        </div>
        <div class="matchup-counters">
          ${this.#renderCounterChips(block.counters ?? [], 6)}
        </div>
      </article>`;
  }

  #renderPokeRow(lineup) {
    return lineup
      .map(
        (p) => `
      <div class="poke-chip">
        <img src="${p.sprite || ''}" alt="" loading="lazy" />
        <span>${p.name}</span>
      </div>`
      )
      .join('');
  }

  #renderCounterList(counters, max) {
    return counters
      .slice(0, max)
      .map(
        (c, i) => `
      <div class="counter-row">
        <span class="counter-rank">${i + 1}</span>
        <img src="${c.sprite || c.pokemon?.sprite || ''}" alt="" loading="lazy" />
        <div class="counter-body">
          <strong>${c.pokemon?.display_name ?? c.name}</strong>
          <p class="counter-note">${(c.types ?? []).map((t) => this.#typeLabel(t)).join(' · ')}${c.note ? ` — ${c.note}` : ''}</p>
        </div>
      </div>`
      )
      .join('');
  }

  #renderCounterChips(counters, max) {
    return counters
      .slice(0, max)
      .map(
        (c) => `
      <div class="counter-chip">
        <img src="${c.sprite || c.pokemon?.sprite || ''}" alt="" loading="lazy" />
        <strong>${c.pokemon?.display_name ?? c.name}</strong>
      </div>`
      )
      .join('');
  }

  #typeLabel(slug) {
    if (slug === 'mixed') return 'Mixte';
    return TYPE_LABELS[slug] ?? slug;
  }
}
