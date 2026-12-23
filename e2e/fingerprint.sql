SELECT md5(string_agg(c::text, '|' ORDER BY id)) FROM customers c;
SELECT md5(string_agg(o::text, '|' ORDER BY id)) FROM orders o;
SELECT md5(string_agg(t::text, '|' ORDER BY customer_id)) FROM totals t;
SELECT md5(string_agg(coalesce("a b", 'null'), '|' ORDER BY "a b"))
FROM "Odd ""Name";
SELECT order_count(), nextval('orders_id_seq');
SELECT count(*) FROM pg_indexes WHERE schemaname = 'public';
SELECT count(*) FROM pg_constraint WHERE contype IN ('p', 'f');
