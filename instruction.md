# Défi Discord — Pokédex GO & Guide Team Rocket

> **Objectif** : construire une application web full stack qui sert de **Pokédex Pokémon GO** et de **guide de combat contre la Team Rocket** (sbires, leaders, Giovanni).
>
> **Public** : apprenants dev (HTML/CSS/JS + PHP/MySQL).  
> **Durée indicative** : 2 à 6 semaines selon le palier visé.  
> **Référence possible** : une version complète existe dans ce repo — à utiliser pour t'inspirer, **pas pour copier-coller**.

---

## Pitch (à poster sur Discord)

Tu dois créer un Pokédex interactif orienté **Pokémon GO**, avec un second onglet **Team Rocket** qui indique **quels Pokémon utiliser** pour battre chaque sbire, leader et Giovanni.

Le tout en **POO** (classes PHP + classes JS), avec une base **MySQL** alimentée depuis **PokéAPI**, une UI soignée clair/sombre, et des cartes style **TCG**.

**Seul ou en équipe** — les deux sont acceptés. Viens me voir en **message privé** si tu veux un espace de travail sur mon VPS.

---

## Participation & hébergement

### Seul ou à plusieurs

| Mode | Détail |
|------|--------|
| **Solo** | Tu gères tout le projet toi-même, du front au back. |
| **En équipe** | 2 à 4 personnes max recommandé. Répartissez les paliers (front / back / Rocket / design…) mais **chacun doit comprendre l'ensemble** du code livré. |

En équipe :
- un seul repo Git partagé ;
- précise les noms des membres à la livraison ;
- un **chef de projet** désigné pour contacter le mentor.

### Espace sur le VPS (optionnel)

Tu peux travailler en **local** (Laragon, XAMPP, etc.) ou demander un **environnement en ligne** sur un de mes VPS.

**Pour obtenir un espace :**
1. Envoie-moi un **message privé** (Discord) ;
2. Indique si tu es **seul** ou **en équipe** (avec les pseudos) ;
3. Précise le nom de projet / sous-domaine souhaité si tu en as un.

Je te crée alors un espace dédié (hébergement + base MySQL) pour tester ton app comme en conditions réelles.  
**Ne poste pas tes identifiants en public** — uniquement en MP.

> L'espace VPS est un **bonus confort**, pas une obligation. Le défi reste validable entièrement en local.

---

## Règles non négociables

| Règle | Détail |
|-------|--------|
| **POO obligatoire** | PHP : classes, repositories, controllers. JS : modules ES6 + classes (`Pokemon`, `PokemonCard`, `GoApp`…). Pas de spaghetti dans un seul fichier. |
| **Français** | UI, messages d'erreur, noms Pokémon (via sync FR). |
| **Pas de framework** | Pas de React/Vue/Laravel. HTML/CSS/JS vanilla + PHP natif. |
| **Git** | Commits clairs, branches par feature (`feat/pokedex-go`, `feat/rocket-guide`…). |
| **Accessibilité minimale** | Labels, `aria-*` sur les onglets, focus visible. |

---

## Stack imposée

- **Frontend** : HTML5, CSS3, JavaScript (modules `import`/`export`)
- **Backend** : PHP 8+ (PDO)
- **BDD** : MySQL
- **Environnement** : Laragon en local **ou** espace fourni sur VPS (sur demande en MP)
- **API externe** : [PokéAPI](https://pokeapi.co/) pour remplir la base

---

## Parcours par paliers

Chaque palier = une **livraison Discord** (screenshot + lien repo + courte vidéo ou GIF optionnel).

---

### Palier 1 — Fondations front (sans BDD)

**Objectif** : prouver que tu maîtrises le DOM et les appels API.

- [ ] Page unique avec une **grille de cartes**
- [ ] Afficher **au moins 151 Pokémon** (Kanto) via PokéAPI
- [ ] Chaque carte : **image**, **nom**, **numéro**, **type(s)**
- [ ] Construction DOM dynamique (`createElement`, pas `innerHTML` en boucle pour les cartes)
- [ ] **Barre de recherche** (filtre par nom, debounce 300 ms)
- [ ] **Loader** pendant le chargement
- [ ] **Gestion d'erreur** si l'API est down (message utilisateur)

**Bonus palier 1**
- [ ] Filtre par type
- [ ] Tri (N° / nom A→Z)
- [ ] Hover soigné sur les cartes

---

### Palier 2 — Backend & cache MySQL

**Objectif** : ne plus dépendre de PokéAPI à chaque visite.

- [ ] Schéma SQL : table `pokemon`, `pokemon_types`, `users`, `favorites`
- [ ] Script CLI `php api/sync.php` : import PokéAPI → MySQL (id, name, sprites, types, stats, HP…)
- [ ] API REST PHP (`api/index.php?route=...`) :
  - `GET pokemon/list` — liste paginée
  - `GET pokemon/detail?id=` — fiche complète
- [ ] Frontend branché sur **ta** API (plus PokéAPI directement)
- [ ] Classe JS `ApiService` / `DatabaseApiService` en POO

**Bonus palier 2**
- [ ] Noms français (`display_name`) via endpoint espèces PokéAPI
- [ ] Script sync relançable sans doublons (`INSERT … ON DUPLICATE KEY UPDATE`)

---

### Palier 3 — Pokédex GO (prod-ready)

**Objectif** : pivoter vers les Pokémon disponibles dans GO.

- [ ] Colonne `in_pokemon_go` en base + sync (~1025 espèces)
- [ ] Onglet **Pokédex GO** : recherche, filtre type, tri, **pagination ou load more**
- [ ] **Infinite scroll** (Intersection Observer)
- [ ] Cartes **style TCG** :
  - format portrait (ratio carte)
  - PV, stade (Basic / Rare / Ultra)
  - illustration avec teinte selon le type
  - bi-type : **2 pastilles énergie** + effet visuel distinct
- [ ] **Mode sombre / clair** (persisté en `localStorage`)
- [ ] **Mode chromatique** (toggle → sprites shiny + effet holo)

**Classes JS attendues (minimum)**
```
Pokemon.js          → modèle métier
PokemonCard.js      → rendu carte
GoPokedexView.js    → liste + filtres
GoApiService.js     → appels API GO
ThemeManager.js     → thème clair/sombre
ShinyManager.js     → mode chromatique
InfiniteScroll.js   → scroll infini
```

**Bonus palier 3**
- [ ] Rareté auto (Basic / Rare / Ultra) selon stats ou PV
- [ ] Effet 3D au survol (tilt + holo qui suit la souris)
- [ ] Toasts pour feedback utilisateur

---

### Palier 4 — Guide Team Rocket

**Objectif** : la feature différenciante du projet.

- [ ] Fichier seed `data/rocket.json` (sbires, leaders, Giovanni, leurre)
- [ ] Tables : `rocket_opponents`, `rocket_lineup_slots`, `rocket_counters`
- [ ] Script `php api/sync_go.php` pour importer le JSON
- [ ] Onglet **Team Rocket** :
  - sidebar : liste des adversaires (filtre rôle + type)
  - panneau détail : réplique, conseils, équipes
- [ ] **Sbires** : 10 contres recommandés par type d'équipe
- [ ] **Leaders / Giovanni** : contres **par Pokémon adverse** (pas un bloc générique)
- [ ] Table de types PHP (`TypeChart`) + générateur de contres POO

**Classes PHP attendues (minimum)**
```
TypeChart.php
RocketRepository.php
RocketCounterGenerator.php
PokemonCounterService.php   → contres selon types du Pokémon adverse
RocketController.php
GoController.php
```

**Bonus palier 4**
- [ ] Rotation Giovanni (`data/giovanni.json` + sync)
- [ ] Affichage des faiblesses type (×2) sur chaque matchup

---

### Palier 5 — Comptes & finitions

**Objectif** : niveau projet portfolio.

- [ ] Inscription / connexion (sessions PHP)
- [ ] Favoris liés au compte (API `POST/DELETE favorites`)
- [ ] Pages `login.html` / `register.html` cohérentes avec le design
- [ ] UI pro : pas d'emojis cheap, typo cohérente, spacing 8px, responsive mobile
- [ ] README avec instructions d'install

**Bonus palier 5 (hard mode)**
- [ ] Modal détail Pokémon (stats, évolutions)
- [ ] Filtre favoris uniquement
- [ ] Ligne évolutive cliquable

---

## Endpoints API à implémenter

| Méthode | Route | Description |
|---------|-------|-------------|
| `GET` | `go/meta` | Compteurs GO + état sync |
| `GET` | `go/pokemon/list` | `search`, `type`, `sort`, `offset`, `limit` |
| `GET` | `rocket/list` | `role`, `type` |
| `GET` | `rocket/detail` | `slug` — équipes + contres |
| `GET` | `rocket/giovanni` | Rotation actuelle |
| `POST` | `auth/register` | Inscription |
| `POST` | `auth/login` | Connexion |
| `GET` | `auth/me` | Utilisateur courant |
| `GET/POST/DELETE` | `favorites` | CRUD favoris |

Réponse JSON uniforme :
```json
{ "success": true, "data": { ... } }
{ "success": false, "error": "Message lisible" }
```

---

## Structure de projet recommandée

```
pokedex/
├── index.html
├── login.html / register.html
├── assets/
│   ├── css/          theme.css, style.css, tcg-card.css, rocket.css
│   └── js/
│       ├── app.js
│       └── classes/  POO frontend
├── api/
│   ├── index.php     routeur
│   ├── config.example.php   ← copier en config.php (local, gitignored)
│   ├── sync.php             ← optionnel (palier 2+)
│   ├── sync_go.php          ← optionnel
│   └── classes/      POO backend
├── data/
│   ├── rocket.json
│   └── giovanni.json
└── sql/
    ├── schema.sql
    ├── pokemon_schema.sql
    └── go_schema.sql
```

---

## Critères d'évaluation (100 pts)

| Critère | Points |
|---------|--------|
| POO propre (PHP + JS) | 20 |
| Pokédex GO fonctionnel | 15 |
| Cartes TCG + thèmes clair/sombre | 15 |
| Guide Rocket + contres pertinents | 20 |
| API REST + sync MySQL | 15 |
| UX / design soigné | 10 |
| Git, README, code lisible | 5 |

**Malus** : pas de POO (−30), fetch direct PokéAPI en prod (−15), UI bricolée non responsive (−10).

---

---

## Première installation (obligatoire vs optionnel)

### Obligatoire pour démarrer

1. Cloner le dépôt
2. Copier la config : `api/config.example.php` → `api/config.php` (adapter user/password MySQL)
3. Créer les **tables vides** :

```bash
mysql -u root pokedex < sql/schema.sql
mysql -u root pokedex < sql/pokemon_schema.sql
mysql -u root pokedex < sql/go_schema.sql
```

4. Ouvrir le site dans le navigateur

### Pas obligatoire au premier lancement

| Action | Obligatoire ? | Quand ? |
|--------|---------------|---------|
| `php api/sync.php` | **Non** | Palier 2+ (données Pokémon en BDD) |
| `php api/sync_go.php` | **Non** | Palier 3–4 (GO + Rocket) |
| `php api/sync_french.php` | **Non** | Bonus noms FR |
| `php api/sync_giovanni.php` | **Non** | Bonus rotation Giovanni |
| VPS / espace en ligne | **Non** | Sur demande en MP |
| Auth / favoris | **Non** | Palier 5 |

> **Palier 1** : tu peux coder uniquement en front avec **PokéAPI** — aucun sync, aucune ligne en base.  
> Un bandeau « données manquantes » sur la version complète est normal tant que le sync n'a pas été lancé.

### Fichiers ignorés par Git (`.gitignore`)

- `api/config.php` — config locale (copier `config.example.php`)
- `error_log` — logs Laragon
- `.idea/`, `.vscode/`, `.cursor/` — IDE
- `data/*.local.json` — overrides locaux
- `dumps/`, `*.sql.gz` — exports MySQL (pas les schémas `sql/*.sql`)

Le **code source**, les **schémas** `sql/*.sql` et les seeds `data/rocket.json` / `data/giovanni.json` restent dans le repo.

---

## Commandes install (checklist mentor)

```bash
# Obligatoire — structure BDD vide
mysql -u root pokedex < sql/schema.sql
mysql -u root pokedex < sql/pokemon_schema.sql
mysql -u root pokedex < sql/go_schema.sql

cp api/config.example.php api/config.php   # puis éditer si besoin

# Optionnel — remplir la base (palier 2+)
php api/sync.php          # Import PokéAPI complet + GO + Rocket
php api/sync_go.php       # GO + Rocket seulement (si Pokémon déjà sync)
php api/sync_french.php   # Noms FR seuls
php api/sync_giovanni.php # Rotation Giovanni (bonus)
```

Puis `http://pokedex.test` + **Ctrl+F5** après chaque modif JS/CSS.

---

## Pokémon de test (validation rapide)

| Pokémon | N° | Vérifier |
|---------|-----|----------|
| Bulbizarre | 1 | Bi-type Plante/Poison, badge visible |
| Dracaufeu | 6 | Rareté **Rare**, bordure dorée |
| Mewtwo | 150 | Rareté **Ultra**, effet holo |
| Sbire Feu | — | 10 contres cohérents |
| Sierra / Cliff | — | Contres **par Pokémon** de l'équipe |
| Giovanni | — | Rotation + boss légendaire ombre |

---

## Ressources

- [PokéAPI](https://pokeapi.co/docs/v2)
- [Bulbapedia — Team GO Rocket](https://bulbapedia.bulbagarden.net/wiki/Team_GO_Rocket)
- [MDN — Classes JS](https://developer.mozilla.org/fr/docs/Web/JavaScript/Reference/Classes)
- [PHP PDO](https://www.php.net/manual/fr/book.pdo.php)

---

## Livraison Discord

Quand tu finis un palier, poste :

1. **Palier X terminé**
2. Lien GitHub (repo public ou accès mentor)
3. 2–3 screenshots (desktop + mobile + onglet Rocket)
4. Ce qui reste à faire / blocages

Tag : `@Mentor` pour review.

---

## Version courte (message épinglé Discord)

```
🎯 DÉFI POKÉDEX GO + TEAM ROCKET

Stack : HTML/CSS/JS + PHP/MySQL (POO obligatoire, pas de framework)

👤 Seul ou 👥 en équipe (2–4 max) — les deux OK
🖥️ Local (Laragon) ou VPS : MP moi pour te créer un espace en ligne

Paliers :
1️⃣ Grille Pokémon via PokéAPI
2️⃣ Cache MySQL + API REST
3️⃣ Pokédex GO + cartes TCG + dark mode + shiny
4️⃣ Guide Rocket (contres sbires/leaders/Giovanni)
5️⃣ Auth + favoris + polish

Règles : français, Git propre, UI soignée.
Install : schémas SQL + config.php (sync PAS obligatoire au début).
Détails complets → instruction.md du repo.

Bonus légendaire : holo 3D, rotation Giovanni, modal évolutions.
```

---

*Bonne chance, Dresseur — la Team Rocket n'attend pas.* 🚀
