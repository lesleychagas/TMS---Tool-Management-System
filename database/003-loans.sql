-- Aplicar uma vez no banco TMS existente, após 001 e 002.
-- Somente novas tabelas. Sem seed, alteração do estoque ou comando de hardware.
CREATE TABLE loans (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  item_id INT NOT NULL,
  user_id INT NOT NULL,
  quantity INT NOT NULL,
  returned_quantity INT NOT NULL DEFAULT 0,
  request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  returned_at TIMESTAMP(3) NULL DEFAULT NULL,
  CONSTRAINT fk_loan_item FOREIGN KEY (item_id) REFERENCES items(id),
  CONSTRAINT fk_loan_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT ck_loan_quantity CHECK (quantity BETWEEN 1 AND 1000000),
  CONSTRAINT ck_loan_returned CHECK (returned_quantity BETWEEN 0 AND quantity),
  INDEX idx_loan_item (item_id)
) ENGINE=InnoDB;

CREATE TABLE loan_returns (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  loan_id INT NOT NULL,
  user_id INT NOT NULL,
  quantity INT NOT NULL,
  request_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT fk_return_loan FOREIGN KEY (loan_id) REFERENCES loans(id),
  CONSTRAINT fk_return_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT ck_return_quantity CHECK (quantity BETWEEN 1 AND 1000000)
) ENGINE=InnoDB;
