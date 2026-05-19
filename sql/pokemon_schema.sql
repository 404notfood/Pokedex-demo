-- Extension Pokédex : cache MySQL des Pokémon (à importer après schema.sql)
USE pokedex;

DROP TABLE IF EXISTS evolution_relations;
DROP TABLE IF EXISTS evolution_members;
DROP TABLE IF EXISTS evolution_chains;
DROP TABLE IF EXISTS region_pokemon;
DROP TABLE IF EXISTS regions;
DROP TABLE IF EXISTS pokemon_types;
DROP TABLE IF EXISTS pokemon;

CREATE TABLE pokemon (
  id INT UNSIGNED PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  sprite VARCHAR(512) NOT NULL DEFAULT '',
  sprite_shiny VARCHAR(512) NOT NULL DEFAULT '',
  sprite_hd VARCHAR(512) NOT NULL DEFAULT '',
  sprite_hd_shiny VARCHAR(512) NOT NULL DEFAULT '',
  primary_type VARCHAR(20) NOT NULL DEFAULT 'normal',
  species_id INT UNSIGNED NULL,
  height SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  weight SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  hp SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  stats JSON NULL,
  abilities JSON NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_pokemon_name (name),
  INDEX idx_pokemon_primary_type (primary_type),
  INDEX idx_pokemon_species (species_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE pokemon_types (
  pokemon_id INT UNSIGNED NOT NULL,
  type_name VARCHAR(20) NOT NULL,
  slot TINYINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (pokemon_id, type_name),
  INDEX idx_type_name (type_name),
  CONSTRAINT fk_pt_pokemon FOREIGN KEY (pokemon_id) REFERENCES pokemon(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE regions (
  slug VARCHAR(30) PRIMARY KEY,
  label VARCHAR(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE region_pokemon (
  region_slug VARCHAR(30) NOT NULL,
  pokemon_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (region_slug, pokemon_id),
  INDEX idx_rp_pokemon (pokemon_id),
  CONSTRAINT fk_rp_region FOREIGN KEY (region_slug) REFERENCES regions(slug) ON DELETE CASCADE,
  CONSTRAINT fk_rp_pokemon FOREIGN KEY (pokemon_id) REFERENCES pokemon(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE evolution_chains (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  api_chain_id INT UNSIGNED NOT NULL,
  UNIQUE KEY uniq_api_chain (api_chain_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE evolution_members (
  chain_id INT UNSIGNED NOT NULL,
  pokemon_id INT UNSIGNED NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (chain_id, pokemon_id),
  CONSTRAINT fk_em_chain FOREIGN KEY (chain_id) REFERENCES evolution_chains(id) ON DELETE CASCADE,
  CONSTRAINT fk_em_pokemon FOREIGN KEY (pokemon_id) REFERENCES pokemon(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE evolution_relations (
  pokemon_id INT UNSIGNED NOT NULL,
  related_pokemon_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (pokemon_id, related_pokemon_id),
  INDEX idx_er_related (related_pokemon_id),
  CONSTRAINT fk_er_pokemon FOREIGN KEY (pokemon_id) REFERENCES pokemon(id) ON DELETE CASCADE,
  CONSTRAINT fk_er_related FOREIGN KEY (related_pokemon_id) REFERENCES pokemon(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO regions (slug, label) VALUES
  ('kanto', 'Kanto'),
  ('johto', 'Johto'),
  ('hoenn', 'Hoenn'),
  ('sinnoh', 'Sinnoh'),
  ('unova', 'Unova'),
  ('kalos', 'Kalos'),
  ('alola', 'Alola'),
  ('galar', 'Galar'),
  ('hisui', 'Hisui'),
  ('paldea', 'Paldea');
