-- Mock Final Exam 6 : Team Tasks API   (รันซ้ำได้เพื่อรีเซ็ตข้อมูล)
DROP DATABASE IF EXISTS team_db;
CREATE DATABASE team_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE team_db;

CREATE TABLE teams (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  CONSTRAINT uq_teams_name UNIQUE (name)
) ENGINE=InnoDB;

CREATE TABLE members (
  id      INT AUTO_INCREMENT PRIMARY KEY,
  email   VARCHAR(150)  NOT NULL,
  name    VARCHAR(100)  NOT NULL,
  role    ENUM('LEAD','DEV','QA') NOT NULL DEFAULT 'DEV',
  salary  DECIMAL(10,2) NOT NULL,
  team_id INT NULL,
  CONSTRAINT uq_members_email UNIQUE (email),
  CONSTRAINT fk_members_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE tasks (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  title     VARCHAR(150) NOT NULL,
  status    ENUM('TODO','DOING','DONE') NOT NULL DEFAULT 'TODO',
  points    INT NOT NULL,
  member_id INT NOT NULL,
  CONSTRAINT fk_tasks_member FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO teams (id, name) VALUES (1,'Backend'),(2,'Frontend'),(3,'QA');

INSERT INTO members (id, email, name, role, salary, team_id) VALUES
(1,'anan@int161.dev','Anan','LEAD',60000,1),
(2,'anya@corp.co.th','Anya','DEV',45000,1),
(3,'boss@int161.dev','Boss','DEV',40000,1),
(4,'chai@corp.co.th','Chai','DEV',42000,2),
(5,'dao@int161.dev','Dao','LEAD',58000,2),
(6,'ekk@int161.dev','Ekk','QA',35000,3),
(7,'fah@corp.co.th','Fah','QA',33000,3),
(8,'gift@int161.dev','Gift','DEV',30000,NULL);

INSERT INTO tasks (title, status, points, member_id) VALUES
('Design API','DONE',5,1),('Review PR','DONE',3,1),
('Write docs','TODO',2,2),('Build auth','DOING',8,2),
('Fix bug 12','TODO',3,3),('Add index','DONE',5,3),
('Landing page','DOING',5,4),
('UI kit','DONE',8,5),
('Test login','TODO',1,6),('Test cart','TODO',2,6),
('Setup laptop','TODO',3,8);

ALTER TABLE members AUTO_INCREMENT = 100;
ALTER TABLE tasks AUTO_INCREMENT = 100;
