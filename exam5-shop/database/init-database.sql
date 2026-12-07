-- ====================================================================
-- Mock Final Exam 5 : Shop Orders API   (รันซ้ำได้เพื่อรีเซ็ตข้อมูล)
-- ====================================================================
DROP DATABASE IF EXISTS shop_db;
CREATE DATABASE shop_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE shop_db;

CREATE TABLE categories (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  CONSTRAINT uq_categories_name UNIQUE (name)
) ENGINE=InnoDB;

CREATE TABLE products (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  sku         VARCHAR(20)   NOT NULL,
  name        VARCHAR(150)  NOT NULL,
  category_id INT           NOT NULL,
  price       DECIMAL(10,2) NOT NULL,
  stock       INT           NOT NULL DEFAULT 0,
  is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
  CONSTRAINT uq_products_sku UNIQUE (sku),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE orders (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  customer_email VARCHAR(150) NOT NULL,
  customer_name VARCHAR(100)  NOT NULL,
  status        ENUM('PENDING','PAID','SHIPPED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  total         DECIMAL(12,2) NOT NULL,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_orders_customer (customer_email),
  INDEX idx_orders_status (status)
) ENGINE=InnoDB;

CREATE TABLE order_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT NOT NULL,
  product_id INT NOT NULL,
  quantity   INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,   -- ราคา ณ ตอนสั่ง
  CONSTRAINT uq_order_items_order_product UNIQUE (order_id, product_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

INSERT INTO categories (id, name) VALUES (1,'Laptops'),(2,'Phones'),(3,'Accessories'),(4,'Audio');

INSERT INTO products (id, sku, name, category_id, price, stock, is_active) VALUES
(1,'LAP-001','ThinkPad X1 Carbon',1,52900,5,TRUE),
(2,'LAP-002','MacBook Air M3',1,39900,8,TRUE),
(3,'LAP-003','ASUS Zenbook 14',1,32900,0,TRUE),
(4,'LAP-004','Dell XPS 13',1,45900,3,TRUE),
(5,'PHN-001','iPhone 16',2,32900,12,TRUE),
(6,'PHN-002','Galaxy S25',2,29900,7,TRUE),
(7,'PHN-003','Pixel 9',2,27900,2,TRUE),
(8,'PHN-004','Nokia 3310 Reissue',2,1990,50,FALSE),
(9,'ACC-001','USB-C Hub 7-in-1',3,1290,40,TRUE),
(10,'ACC-002','Laptop Stand Aluminium',3,890,25,TRUE),
(11,'ACC-003','Wireless Mouse',3,690,60,TRUE),
(12,'ACC-004','Mechanical Keyboard',3,2490,15,TRUE),
(13,'ACC-005','Phone Case Clear',3,390,0,TRUE),
(14,'AUD-001','AirPods Pro 2',4,8990,10,TRUE),
(15,'AUD-002','Sony WH-1000XM5',4,12900,6,TRUE),
(16,'AUD-003','JBL Flip 6',4,3990,9,TRUE),
(17,'AUD-004','Wired Earphones',4,290,100,TRUE),
(18,'LAP-005','MacBook Pro 14',1,69900,4,TRUE),
(19,'PHN-005','iPhone 16 Pro',2,42900,1,TRUE),
(20,'ACC-006','Screen Cleaner Kit',3,190,80,TRUE);

INSERT INTO orders (id, customer_email, customer_name, status, total, created_at) VALUES
(1,'alice@int161.dev','alice','PAID',54190,'2026-10-01 10:00:00'),
(2,'bob@int161.dev','bob','SHIPPED',33590,'2026-10-03 12:00:00'),
(3,'alice@int161.dev','alice','PENDING',1780,'2026-10-05 09:30:00'),
(4,'carol@int161.dev','carol','CANCELLED',8990,'2026-10-07 15:00:00'),
(5,'bob@int161.dev','bob','PENDING',15390,'2026-10-10 08:00:00'),
(6,'carol@int161.dev','carol','PAID',3990,'2026-10-12 18:45:00'),
(7,'alice@int161.dev','alice','SHIPPED',580,'2026-10-15 11:00:00'),
(8,'dan@int161.dev','dan','PENDING',29900,'2026-10-20 14:00:00');

INSERT INTO order_items (id, order_id, product_id, quantity, unit_price) VALUES
(1,1,1,1,52900),(2,1,9,1,1290),
(3,2,5,1,32900),(4,2,11,1,690),
(5,3,10,2,890),
(6,4,14,1,8990),
(7,5,15,1,12900),(8,5,12,1,2490),
(9,6,16,1,3990),
(10,7,17,2,290),
(11,8,6,1,29900);
ALTER TABLE products AUTO_INCREMENT = 100;
ALTER TABLE orders AUTO_INCREMENT = 100;
ALTER TABLE order_items AUTO_INCREMENT = 100;
