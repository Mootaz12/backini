CREATE TABLE customers (
  id serial PRIMARY KEY,
  name text NOT NULL,
  photo bytea,
  settings jsonb,
  seen_at timestamptz
);
CREATE TABLE orders (
  id serial PRIMARY KEY,
  customer_id int NOT NULL REFERENCES customers (id),
  total numeric(10, 2)
);
CREATE INDEX orders_customer ON orders (customer_id);
CREATE TABLE "Odd ""Name" ("a b" text);

INSERT INTO customers (name, photo, settings, seen_at)
SELECT E'é''"\\ ' || i || E'\n', decode(md5(i::text), 'hex'),
  jsonb_build_object('n', i), timestamptz '2026-01-01' + i * interval '1 hour'
FROM generate_series(1, 20000) i;
INSERT INTO orders (customer_id, total)
SELECT 1 + i % 20000, i / 7.0 FROM generate_series(1, 50000) i;
INSERT INTO "Odd ""Name" VALUES (NULL), (''), (E'\\N');

CREATE VIEW totals AS
  SELECT customer_id, sum(total) AS total FROM orders GROUP BY customer_id;
CREATE FUNCTION order_count() RETURNS bigint LANGUAGE sql
  AS 'SELECT count(*) FROM public.orders';
