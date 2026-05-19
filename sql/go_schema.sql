-- Extension Pokémon GO + Team Rocket (après schema.sql et pokemon_schema.sql)
USE pokedex;

ALTER TABLE pokemon
  ADD COLUMN in_pokemon_go TINYINT(1) NOT NULL DEFAULT 0;

ALTER TABLE pokemon
  ADD INDEX idx_pokemon_in_go (in_pokemon_go);

DROP TABLE IF EXISTS rocket_counters;
DROP TABLE IF EXISTS rocket_lineup_slots;
DROP TABLE IF EXISTS rocket_opponents;

CREATE TABLE rocket_opponents (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(60) NOT NULL UNIQUE,
  role ENUM('grunt', 'leader', 'boss', 'decoy') NOT NULL DEFAULT 'grunt',
  title VARCHAR(80) NOT NULL,
  type_slug VARCHAR(20) NOT NULL DEFAULT 'mixed',
  gender VARCHAR(10) NULL,
  taunt_fr VARCHAR(255) NOT NULL DEFAULT '',
  tips_fr TEXT NULL,
  weakness_types JSON NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  INDEX idx_rocket_role (role),
  INDEX idx_rocket_type (type_slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rocket_lineup_slots (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  opponent_id INT UNSIGNED NOT NULL,
  lineup_index TINYINT UNSIGNED NOT NULL DEFAULT 0,
  slot TINYINT UNSIGNED NOT NULL,
  pokemon_name VARCHAR(80) NOT NULL,
  pokemon_slug VARCHAR(80) NULL,
  INDEX idx_rls_opponent (opponent_id),
  CONSTRAINT fk_rls_opponent FOREIGN KEY (opponent_id) REFERENCES rocket_opponents(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rocket_counters (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  opponent_id INT UNSIGNED NOT NULL,
  counter_name VARCHAR(80) NOT NULL,
  counter_slug VARCHAR(80) NULL,
  counter_types JSON NULL,
  priority TINYINT UNSIGNED NOT NULL DEFAULT 1,
  note_fr VARCHAR(255) NULL,
  INDEX idx_rc_opponent (opponent_id),
  CONSTRAINT fk_rc_opponent FOREIGN KEY (opponent_id) REFERENCES rocket_opponents(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
