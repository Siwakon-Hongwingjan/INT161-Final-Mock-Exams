-- ====================================================================
-- Mock Final Exam 4 : Online Course API   (รันซ้ำได้เพื่อรีเซ็ตข้อมูล)
-- ====================================================================
DROP DATABASE IF EXISTS course_db;
CREATE DATABASE course_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE course_db;

CREATE TABLE instructors (
  id    INT AUTO_INCREMENT PRIMARY KEY,
  name  VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  CONSTRAINT uq_instructors_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE courses (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  code          VARCHAR(6)   NOT NULL,
  title         VARCHAR(150) NOT NULL,
  description   TEXT NULL,
  level         ENUM('BEGINNER','INTERMEDIATE','ADVANCED') NOT NULL,
  price         DECIMAL(8,2) NOT NULL,
  capacity      INT NOT NULL,
  status        ENUM('DRAFT','PUBLISHED','ARCHIVED') NOT NULL DEFAULT 'DRAFT',
  instructor_id INT NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_courses_code UNIQUE (code),
  CONSTRAINT fk_courses_instructor FOREIGN KEY (instructor_id) REFERENCES instructors(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE enrollments (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  course_id    INT NOT NULL,
  student_email VARCHAR(150) NOT NULL,
  student_name VARCHAR(100) NOT NULL,
  enrolled_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_enrollments_course_student UNIQUE (course_id, student_email),
  CONSTRAINT fk_enrollments_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO instructors (id, name, email) VALUES
(1,'Somchai Jaidee','somchai@int161.dev'),
(2,'Ploy Srisuk','ploy@int161.dev'),
(3,'Narin Wong','narin@int161.dev'),
(4,'Kanya Lee','kanya@int161.dev');

INSERT INTO courses (id, code, title, description, level, price, capacity, status, instructor_id) VALUES
(1,'WEB101','HTML & CSS Basics','Build your first web page with semantic HTML and modern CSS.','BEGINNER',0,50,'PUBLISHED',1),
(2,'WEB201','JavaScript Fundamentals','Variables, functions, arrays and the DOM.','BEGINNER',1290,40,'PUBLISHED',1),
(3,'WEB301','React in Practice','Components, hooks and state management with React.','INTERMEDIATE',2490,30,'PUBLISHED',1),
(4,'BKE101','Node.js and Express','Build REST APIs with Express and middleware.','BEGINNER',1590,40,'PUBLISHED',2),
(5,'BKE201','Prisma ORM Deep Dive','Data modeling, relations, filtering and pagination with Prisma.','INTERMEDIATE',1990,3,'PUBLISHED',2),
(6,'BKE301','API Security with JWT','Authentication, authorization and token best practices.','ADVANCED',2990,25,'PUBLISHED',2),
(7,'DAT101','SQL for Beginners','SELECT, JOIN and GROUP BY on MySQL.','BEGINNER',0,100,'PUBLISHED',3),
(8,'DAT201','Data Visualization','Charts and dashboards that tell a story.','INTERMEDIATE',1790,30,'PUBLISHED',3),
(9,'DAT301','Machine Learning Basics','Regression, classification and model evaluation.','ADVANCED',3490,20,'PUBLISHED',3),
(10,'DEV101','Git and GitHub','Version control, branching and pull requests.','BEGINNER',0,80,'PUBLISHED',4),
(11,'DEV201','Docker Essentials','Containers, images and compose for web developers.','INTERMEDIATE',1490,35,'PUBLISHED',4),
(12,'DEV301','Kubernetes for Developers','Deploy and scale containerized applications.','ADVANCED',3990,2,'PUBLISHED',4),
(13,'BKE401','GraphQL APIs','Schemas and resolvers.','ADVANCED',2790,20,'DRAFT',2),
(14,'WEB401','Next.js Full Stack','Server components and data fetching.','ADVANCED',2990,20,'DRAFT',1),
(15,'WEB100','Old jQuery Course','Legacy DOM manipulation with jQuery.','BEGINNER',0,50,'ARCHIVED',1),
(16,'DAT100','Excel for Data','Spreadsheets and pivot tables.','BEGINNER',590,50,'ARCHIVED',3);

INSERT INTO enrollments (id, course_id, student_email, student_name, enrolled_at) VALUES
(1,5,'bob@int161.dev','bob','2026-11-01 09:00:00'),
(2,5,'carol@int161.dev','carol','2026-11-01 10:00:00'),
(3,5,'dan@int161.dev','dan','2026-11-02 09:00:00'),
(4,1,'alice@int161.dev','alice','2026-11-03 09:00:00'),
(5,4,'alice@int161.dev','alice','2026-11-04 09:00:00'),
(6,7,'alice@int161.dev','alice','2026-11-05 09:00:00'),
(7,12,'bob@int161.dev','bob','2026-11-05 10:00:00'),
(8,2,'carol@int161.dev','carol','2026-11-06 09:00:00'),
(9,10,'alice@int161.dev','alice','2026-11-07 09:00:00'),
(10,3,'bob@int161.dev','bob','2026-11-08 09:00:00'),
(11,15,'alice@int161.dev','alice','2026-11-09 09:00:00');
ALTER TABLE courses AUTO_INCREMENT = 100;
ALTER TABLE enrollments AUTO_INCREMENT = 100;
