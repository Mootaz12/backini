PRAGMA user_version = 7;
CREATE TABLE products (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, price REAL, photo BLOB);
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20000)
INSERT INTO products (name, price, photo) SELECT 'Café ''' || i || '''; 🎉' || char(10) || 'x', i / 7.0, randomblob(20) FROM n;
CREATE TABLE orders (product REFERENCES products (id), day TEXT, PRIMARY KEY (product, day)) WITHOUT ROWID;
INSERT INTO orders SELECT id, '2026-12-24' FROM products WHERE id % 3 = 0;
CREATE INDEX by_price ON products (price);
CREATE VIEW cheap AS SELECT name FROM products WHERE price < 10;
CREATE TRIGGER sold AFTER INSERT ON orders BEGIN UPDATE products SET price = price + 1 WHERE id = new.product; END;
CREATE VIRTUAL TABLE search USING fts5 (name, content = 'products', content_rowid = 'id');
INSERT INTO search (search) VALUES ('rebuild');
