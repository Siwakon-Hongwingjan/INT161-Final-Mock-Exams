-- ====================================================================
-- Mock Final Exam 2 : Cinema API   (รันซ้ำได้เพื่อรีเซ็ตข้อมูล)
-- NOTE: ไม่มี UNIQUE (title, release_year) ใน movies -> ต้องเช็คซ้ำในโค้ดเอง
-- ====================================================================
DROP DATABASE IF EXISTS cinema_db;
CREATE DATABASE cinema_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cinema_db;

CREATE TABLE genres (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  CONSTRAINT uq_genres_name UNIQUE (name)
) ENGINE=InnoDB;

CREATE TABLE movies (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  title        VARCHAR(150) NOT NULL,
  genre_id     INT NOT NULL,
  release_year INT NOT NULL,
  duration_min INT NOT NULL,
  rating       DECIMAL(3,1) NOT NULL,
  age_rating   ENUM('G','PG','PG-13','R') NOT NULL DEFAULT 'PG',
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_movies_genre FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

INSERT INTO genres (id, name) VALUES (1,'Action'),(2,'Comedy'),(3,'Drama'),(4,'Sci-Fi'),(5,'Animation');

INSERT INTO movies (id, title, genre_id, release_year, duration_min, rating, age_rating) VALUES
(1,'The Dark Knight',1,2008,152,9.0,'PG-13'),
(2,'Inception',4,2010,148,8.8,'PG-13'),
(3,'Interstellar',4,2014,169,8.7,'PG-13'),
(4,'Parasite',3,2019,132,8.5,'R'),
(5,'Spirited Away',5,2001,125,8.6,'PG'),
(6,'Toy Story',5,1995,81,8.3,'G'),
(7,'Mad Max: Fury Road',1,2015,120,8.1,'R'),
(8,'The Grand Budapest Hotel',2,2014,99,8.1,'R'),
(9,'Superbad',2,2007,113,7.6,'R'),
(10,'The Shawshank Redemption',3,1994,142,9.3,'R'),
(11,'Forrest Gump',3,1994,142,8.8,'PG-13'),
(12,'The Matrix',4,1999,136,8.7,'R'),
(13,'Arrival',4,2016,116,7.9,'PG-13'),
(14,'Up',5,2009,96,8.3,'PG'),
(15,'Coco',5,2017,105,8.4,'PG'),
(16,'John Wick',1,2014,101,7.4,'R'),
(17,'Top Gun: Maverick',1,2022,130,8.2,'PG-13'),
(18,'Home Alone',2,1990,103,7.7,'PG'),
(19,'The Intouchables',3,2011,112,8.5,'R'),
(20,'Dune',4,2021,155,8.0,'PG-13'),
(21,'Finding Nemo',5,2003,100,8.2,'G'),
(22,'Gladiator',1,2000,155,8.5,'R'),
(23,'Groundhog Day',2,1993,101,8.0,'PG'),
(24,'Whiplash',3,2014,106,8.5,'R'),
(25,'Blade Runner 2049',4,2017,164,8.0,'R'),
(26,'Inside Out',5,2015,95,8.1,'PG'),
(27,'Die Hard',1,1988,132,8.2,'R'),
(28,'The Truman Show',2,1998,103,8.2,'PG'),
(29,'La La Land',3,2016,128,8.0,'PG-13'),
(30,'WALL-E',5,2008,98,8.4,'G');
ALTER TABLE movies AUTO_INCREMENT = 100;
