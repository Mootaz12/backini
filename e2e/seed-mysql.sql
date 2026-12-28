SET NAMES utf8mb4;
CREATE TABLE digits (d int);
INSERT INTO digits VALUES (0),(1),(2),(3),(4),(5),(6),(7),(8),(9);
CREATE VIEW numbers AS
  SELECT 1 + a.d + 10 * b.d + 100 * c.d + 1000 * e.d + 10000 * f.d AS i
  FROM digits a, digits b, digits c, digits e, digits f;

CREATE TABLE customers (
  id int AUTO_INCREMENT PRIMARY KEY,
  name varchar(100) NOT NULL,
  photo blob,
  settings json,
  seen_at timestamp NULL,
  initial char(1) AS (left(name, 1)) STORED,
  FULLTEXT KEY customers_name (name)
) DEFAULT CHARSET = utf8mb4;
CREATE TABLE orders (
  id int AUTO_INCREMENT PRIMARY KEY,
  customer_id int NOT NULL,
  total decimal(10, 2),
  state enum('new', 'paid') NOT NULL DEFAULT 'new',
  KEY orders_customer (customer_id),
  CONSTRAINT orders_customer_fk FOREIGN KEY (customer_id) REFERENCES customers (id)
);
CREATE TABLE `odd ``"name` (`a b` text);
CREATE TABLE audit (id int AUTO_INCREMENT PRIMARY KEY, what varchar(20));

INSERT INTO customers (name, photo, settings, seen_at)
SELECT concat('é''"\\ 😀 ', i, '\n'), unhex(sha2(i, 256)), json_object('n', i),
  timestamp('2026-01-01') + INTERVAL i MINUTE
FROM numbers WHERE i <= 20000 ORDER BY i;
INSERT INTO orders (customer_id, total)
SELECT 1 + i % 20000, i / 7 FROM numbers WHERE i <= 50000 ORDER BY i;
INSERT INTO `odd ``"name` VALUES (NULL), (''), ('\\N'), ('-- Dump completed');

CREATE VIEW totals AS
  SELECT customer_id, sum(total) AS total FROM orders GROUP BY customer_id;
DELIMITER //
CREATE FUNCTION order_count() RETURNS bigint READS SQL DATA
BEGIN
  RETURN (SELECT count(*) FROM orders);
END//
CREATE PROCEDURE pay(IN order_id int)
BEGIN
  UPDATE orders SET state = 'paid' WHERE id = order_id;
END//
CREATE TRIGGER orders_added AFTER INSERT ON orders FOR EACH ROW
BEGIN
  INSERT INTO audit (what) VALUES (concat('order ', NEW.id));
END//
CREATE EVENT forget ON SCHEDULE EVERY 1 YEAR STARTS '2030-01-01 00:00:00' DO
BEGIN
  DELETE FROM audit;
END//
DELIMITER ;
