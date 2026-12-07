-- ====================================================================
-- Mock Final Exam 3 : Hotel Booking API   (รันซ้ำได้เพื่อรีเซ็ตข้อมูล)
-- ====================================================================
DROP DATABASE IF EXISTS hotel_db;
CREATE DATABASE hotel_db DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hotel_db;

CREATE TABLE rooms (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  room_no         VARCHAR(10)  NOT NULL,
  type            ENUM('STANDARD','DELUXE','SUITE') NOT NULL,
  price_per_night DECIMAL(10,2) NOT NULL,
  capacity        INT NOT NULL,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT uq_rooms_room_no UNIQUE (room_no)
) ENGINE=InnoDB;

CREATE TABLE bookings (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  room_id     BIGINT NOT NULL,
  guest_name  VARCHAR(100) NOT NULL,   -- ชื่อผู้จอง
  check_in    DATE NOT NULL,
  check_out   DATE NOT NULL,           -- วันออก (ไม่นับเป็นคืนที่พัก)
  guests      INT NOT NULL,
  status      ENUM('CONFIRMED','CANCELLED') NOT NULL DEFAULT 'CONFIRMED',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE RESTRICT,
  INDEX idx_bookings_guest (guest_name),
  INDEX idx_bookings_room_dates (room_id, check_in, check_out)
) ENGINE=InnoDB;

INSERT INTO rooms (id, room_no, type, price_per_night, capacity, is_active) VALUES
(1,'101','STANDARD',1200.00,2,TRUE),
(2,'102','STANDARD',1200.00,2,TRUE),
(3,'103','STANDARD',1350.00,3,TRUE),
(4,'104','STANDARD',1350.00,3,FALSE),
(5,'201','DELUXE',2200.00,2,TRUE),
(6,'202','DELUXE',2400.00,3,TRUE),
(7,'203','DELUXE',2400.00,4,TRUE),
(8,'204','DELUXE',2600.00,4,TRUE),
(9,'301','SUITE',4500.00,4,TRUE),
(10,'302','SUITE',5200.00,5,TRUE),
(11,'303','SUITE',6800.00,6,TRUE),
(12,'304','SUITE',6800.00,6,FALSE);

INSERT INTO bookings (id, room_id, guest_name, check_in, check_out, guests, status) VALUES
(1, 1,'alice','2027-01-10','2027-01-13',2,'CONFIRMED'),
(2, 1,'bob','2027-01-13','2027-01-15',1,'CONFIRMED'),
(3, 5,'alice','2027-02-01','2027-02-05',2,'CONFIRMED'),
(4, 5,'carol','2027-02-10','2027-02-12',2,'CANCELLED'),
(5, 9,'bob','2027-03-01','2027-03-04',3,'CONFIRMED'),
(6, 9,'carol','2027-03-04','2027-03-06',4,'CONFIRMED'),
(7, 3,'alice','2027-04-20','2027-04-22',3,'CANCELLED'),
(8, 7,'alice','2027-05-01','2027-05-03',4,'CONFIRMED'),
(9, 10,'bob','2027-06-10','2027-06-15',5,'CONFIRMED'),
(10,2,'alice','2027-07-01','2027-07-02',1,'CONFIRMED');
ALTER TABLE rooms AUTO_INCREMENT = 100;
ALTER TABLE bookings AUTO_INCREMENT = 100;
