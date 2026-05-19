# Pokémon GO · Guide Team Rocket

Application web POO (HTML/CSS/JS + PHP/MySQL) pour parcourir les Pokémon disponibles dans **Pokémon GO** et consulter comment battre les **sbires, leaders et Giovanni** de la Team Rocket.

## Stack

- **Frontend** : HTML5, CSS3, JavaScript ES6+ (classes / modules)
- **Backend** : PHP 8 (POO + PDO)
- **Base** : MySQL
- **Données** : cache PokéAPI (via sync) + seed Team Rocket (`data/rocket.json`)

## Fonctionnalités

### Pokédex GO
- Liste des Pokémon marqués disponibles dans GO (~1025)
- Recherche, filtre par type, tri, pagination, mode chromatique

### Guide Team Rocket
- **26 adversaires** : sbires, leaders, Giovanni, leurre
- Équipes possibles et **contres recommandés**

### Compte (optionnel)
- Inscription / connexion, favoris

---

## Première installation

### Obligatoire

| Étape | Commande / action |
|-------|-------------------|
| 1. Cloner le repo | `git clone …` |
| 2. Config PHP | `cp api/config.example.php api/config.php` puis éditer si besoin |
| 3. Créer la base vide | Importer les **schémas** SQL (tables vides) |

```bash
mysql -u root -p < sql/schema.sql
mysql -u root -p < sql/pokemon_schema.sql
mysql -u root -p < sql/go_schema.sql
```

| 4. Ouvrir l'app | `http://pokedex.test` (Laragon) ou ton vhost |

> **Le sync PokéAPI n'est pas obligatoire au premier lancement.**  
> Tu peux commencer le **palier 1** (front + PokéAPI directe) sans rien importer.  
> L'app affichera un bandeau tant que la base est vide — c'est normal.

### Optionnel (quand tu en as besoin)

| Étape | Quand l'exécuter | Commande |
|-------|------------------|----------|
| Import Pokémon complet | Palier 2+ (API MySQL) | `php api/sync.php` (~plusieurs min) |
| GO + Rocket seulement | Base déjà remplie, refresh Rocket | `php api/sync_go.php` |
| Noms français uniquement | Après sync Pokémon | `php api/sync_french.php` |
| Rotation Giovanni | Bonus / mise à jour | `php api/sync_giovanni.php` |

`sync.php` inclut déjà GO + Team Rocket à la fin — pas besoin de `sync_go.php` juste après un premier `sync.php`.

---

## Démarrage rapide par palier (défi apprenants)

| Palier | BDD + sync requis ? |
|--------|---------------------|
| 1 — Front PokéAPI | Non |
| 2 — API + MySQL | Oui → `sync.php` |
| 3 — Pokédex GO | Oui → `sync.php` ou `sync_go.php` si Pokémon déjà en base |
| 4 — Team Rocket | Oui → `sync_go.php` (seed `data/rocket.json`) |
| 5 — Auth / favoris | Schéma `schema.sql` (users) |

Détail complet : voir [`instruction.md`](instruction.md).

---

## Onglets

| Onglet | Contenu |
|--------|---------|
| **Pokédex GO** | Pokémon GO en base |
| **Team Rocket** | Adversaires + contres |

## API

- `GET go/meta` — stats GO + état sync
- `GET go/pokemon/list` — liste paginée
- `GET rocket/list` — adversaires
- `GET rocket/detail?slug=` — détail + contres

## Fichiers clés

- `instruction.md` — cahier des charges défi Discord
- `data/rocket.json` — données Rocket
- `data/giovanni.json` — rotation Giovanni
- `api/config.example.php` — modèle de config (copier en `config.php`)

## Git

Fichiers ignorés (voir [`.gitignore`](.gitignore)) :

- `api/config.php` — copier depuis `config.example.php`
- `error_log` — logs Laragon
- `.idea/` / `.vscode/` / `.cursor/` — IDE
- `data/*.local.json` — variantes locales des seeds
- `dumps/`, `*.sql.gz` — exports MySQL (pas les fichiers `sql/*.sql`)

Les seeds `data/rocket.json` et `data/giovanni.json` restent dans le repo.
