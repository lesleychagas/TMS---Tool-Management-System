-- Aplicar uma vez em banco NOVO e vazio, selecionado explicitamente no cliente.
-- MySQL 8.0.16+ (CHECK efetivo). Não cria banco/usuário nem remove dados.
CREATE TABLE drawers (
  id TINYINT UNSIGNED NOT NULL,
  name VARCHAR(70) NOT NULL,
  channel TINYINT UNSIGNED NOT NULL,
  status ENUM('available', 'maintenance') NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_drawer_channel UNIQUE (channel),
  CONSTRAINT ck_drawer_id CHECK (id BETWEEN 1 AND 64),
  CONSTRAINT ck_drawer_channel CHECK (channel BETWEEN 1 AND 64),
  CONSTRAINT ck_drawer_name CHECK (CHAR_LENGTH(TRIM(name)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE items (
  id INT NOT NULL AUTO_INCREMENT,
  code VARCHAR(32) NOT NULL,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(70) NOT NULL,
  drawer_id TINYINT UNSIGNED NOT NULL,
  quantity INT NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_item_code UNIQUE (code),
  CONSTRAINT fk_item_drawer FOREIGN KEY (drawer_id) REFERENCES drawers (id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT ck_item_quantity CHECK (quantity BETWEEN 0 AND 1000000),
  CONSTRAINT ck_item_code CHECK (CHAR_LENGTH(TRIM(code)) > 0),
  CONSTRAINT ck_item_name CHECK (CHAR_LENGTH(TRIM(name)) > 0),
  CONSTRAINT ck_item_category CHECK (CHAR_LENGTH(TRIM(category)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
