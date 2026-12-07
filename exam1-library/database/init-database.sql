-- ====================================================================
-- Mock Final Exam 1 : Library API   (รันซ้ำได้เพื่อรีเซ็ตข้อมูล)
-- mysql -u root -p < database/init-database.sql
-- ====================================================================
DROP DATABASE IF EXISTS library_db;
CREATE DATABASE library_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE library_db;

CREATE TABLE authors (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  nationality VARCHAR(50)  NOT NULL,
  birth_year  INT NULL,
  CONSTRAINT uq_authors_name UNIQUE (name)
) ENGINE=InnoDB;

CREATE TABLE books (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  isbn           CHAR(13)      NOT NULL,
  title          VARCHAR(200)  NOT NULL,
  author_id      INT           NOT NULL,
  price          DECIMAL(8,2)  NOT NULL,
  published_year INT           NOT NULL,
  stock          INT           NOT NULL DEFAULT 0,
  created_at     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_books_isbn UNIQUE (isbn),
  CONSTRAINT fk_books_author FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

INSERT INTO authors (id, name, nationality, birth_year) VALUES
(1, 'Haruki Murakami', 'Japanese', 1949),
(2, 'George Orwell', 'British', 1903),
(3, 'Agatha Christie', 'British', 1890),
(4, 'Paulo Coelho', 'Brazilian', 1947),
(5, 'Yuval Noah Harari', 'Israeli', 1976),
(6, 'Chart Korbjitti', 'Thai', 1954);

INSERT INTO books (id, isbn, title, author_id, price, published_year, stock) VALUES
(1,  '9780099448822', 'Norwegian Wood',                    1, 395.00, 1987, 12),
(2,  '9780099458326', 'Kafka on the Shore',                1, 450.00, 2002, 8),
(3,  '9781784703875', '1Q84',                              1, 690.00, 2009, 5),
(4,  '9780099448792', 'The Wind-Up Bird Chronicle',        1, 520.00, 1994, 0),
(5,  '9781846558221', 'Killing Commendatore',              1, 610.00, 2017, 3),
(6,  '9780451524935', '1984',                              2, 299.00, 1949, 20),
(7,  '9780451526342', 'Animal Farm',                       2, 199.00, 1945, 25),
(8,  '9780156421171', 'Homage to Catalonia',               2, 320.00, 1938, 4),
(9,  '9780062073488', 'And Then There Were None',          3, 280.00, 1939, 15),
(10, '9780062693662', 'Murder on the Orient Express',      3, 310.00, 1934, 9),
(11, '9780062073556', 'Death on the Nile',                 3, 295.00, 1937, 7),
(12, '9780062074003', 'The Murder of Roger Ackroyd',       3, 285.00, 1926, 2),
(13, '9780062073501', 'The ABC Murders',                   3, 270.00, 1936, 6),
(14, '9780062315007', 'The Alchemist',                     4, 350.00, 1988, 30),
(15, '9780061122095', 'Veronika Decides to Die',           4, 330.00, 1998, 5),
(16, '9780060832810', 'Brida',                             4, 315.00, 1990, 0),
(17, '9780062042743', 'Aleph',                             4, 360.00, 2010, 4),
(18, '9780062316097', 'Sapiens',                           5, 590.00, 2011, 18),
(19, '9780062464316', 'Homo Deus',                         5, 560.00, 2015, 11),
(20, '9780525512172', '21 Lessons for the 21st Century',   5, 540.00, 2018, 9),
(21, '9786167195085', 'The Judgment',                      6, 260.00, 1981, 14),
(22, '9786167195092', 'Time',                              6, 245.00, 1994, 3),
(23, '9786167195108', 'The Path of the Dog',               6, 230.00, 1989, 1),
(24, '9780099529125', 'Hard-Boiled Wonderland and the End of the World', 1, 480.00, 1985, 2);
ALTER TABLE books AUTO_INCREMENT = 100;
