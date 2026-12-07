# 🎓 ข้อสอบจำลอง Final 4: Online Course API
## ระดับความยาก: ⭐⭐⭐⭐ Intermediate+ · เวลา 120 นาที · 110 คะแนน (คิดเต็ม 100)

### 👤 ข้อมูลผู้เข้าสอบ
* **Student ID:** `6812346789` · **ชื่อ:** `Practice Student` · **Secret Key:** `FX4-KEY`
* **ฐานข้อมูล:** `course_db` · **เนื้อหาที่วัด:** `OR` หลาย field, `NOT`/status filter, `_count` ของ relation, **cursor pagination**, composite unique (`P2002`), กฎธุรกิจ (ที่นั่งเต็ม), `.transform()` ใน Zod

### ⏱️ แนะนำการแบ่งเวลา
| เวลา | งาน |
|---|---|
| 00:00-00:20 | import DB, `.env`, `db pull`, `/student-info` |
| 00:20-01:00 | ข้อ 1 list (search OR + filter + sort + seatsLeft), ข้อ 2 detail |
| 01:00-01:30 | ข้อ 3 enroll (404 / 409 สองแบบ) |
| 01:30-01:50 | ข้อ 4 cursor pagination, ข้อ 5 ถอน |
| 01:50-02:00 | ข้อ 6 POST course |

<!-- COMMON-NOAUTH -->

---

## 🗄️ 4. ฐานข้อมูล `course_db`
`instructors` 1 : N `courses` 1 : N `enrollments`

| ตาราง `courses` | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | INT PK AI | 16 คอร์ส: id 1-12 `PUBLISHED`, 13-14 `DRAFT`, 15-16 `ARCHIVED` |
| `code` | VARCHAR(6) | UNIQUE เช่น `WEB101` |
| `title` | VARCHAR(150) | |
| `description` | TEXT NULL | |
| `level` | ENUM('BEGINNER','INTERMEDIATE','ADVANCED') | |
| `price` | DECIMAL(8,2) | 0 = ฟรี |
| `capacity` | INT | จำนวนที่นั่ง |
| `status` | ENUM('DRAFT','PUBLISHED','ARCHIVED') | DEFAULT `DRAFT` |
| `instructor_id` | INT | FK → instructors(id) |

| ตาราง `instructors` | `id`, `name`, `email` (UNIQUE) |
|---|---|

| ตาราง `enrollments` | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | INT PK AI | |
| `course_id` | INT | FK → courses(id) |
| `student_email` | VARCHAR(150) | อีเมลผู้สมัคร (รับจาก body) เช่น `alice@int161.dev` |
| `student_name` | VARCHAR(100) | ชื่อผู้สมัคร (รับจาก body) |
| `enrolled_at` | TIMESTAMP | DEFAULT now |
| | | **UNIQUE (`course_id`, `student_email`)** สมัครคอร์สเดิมซ้ำไม่ได้ |

> 💡 จำนวนคนที่สมัครแล้วใช้ `_count` ได้ เช่น `select: { capacity: true, _count: { select: { enrollments: true } } }` → `seatsLeft = capacity - _count.enrollments`

---

## 📋 5. Endpoints
> คนทั่วไปเห็นเฉพาะคอร์ส **`PUBLISHED`** เท่านั้น (DRAFT/ARCHIVED ถือว่า "ไม่พบ" → 404)

### 0) [GET] `/student-info` — 10 คะแนน
คืน `{ studentId, name, secretKey: "FX4-KEY", ip, time }` จาก query `ip`, `time`

### 1) [GET] `/courses` — 25 คะแนน
| Query | กติกา |
|---|---|
| `page`, `limit` | default 1 / **6**, limit ≤ 30 |
| `q` | 1-50 ตัว ค้นใน `title` **หรือ** `description` **หรือ** `code` (contains) |
| `level` | comma list ของ `BEGINNER, INTERMEDIATE, ADVANCED` |
| `free` | `true` → price = 0 · `false` → price > 0 |
| `instructorId` | int ≥ 1 |
| `sort` | `newest` (id มากไปน้อย, default) · `price_asc` · `price_desc` · `title` — ค่าเท่ากันให้เรียง `id` asc |

Summary DTO:
```json
{ "id": 5, "code": "BKE201", "title": "Prisma ORM Deep Dive", "level": "INTERMEDIATE", "price": 1990, "instructor": "Ploy Srisuk", "seatsLeft": 0 }
```

### 2) [GET] `/courses/:id` — 10 คะแนน
```json
{ "success": true, "data": { "id": 5, "code": "BKE201", "title": "Prisma ORM Deep Dive",
  "description": "Data modeling, relations, filtering and pagination with Prisma.", "level": "INTERMEDIATE", "price": 1990,
  "capacity": 3, "enrolled": 3, "seatsLeft": 0, "instructor": { "id": 2, "name": "Ploy Srisuk", "email": "ploy@int161.dev" } } }
```
ไม่พบ หรือไม่ใช่ `PUBLISHED` → 404

### 3) [POST] `/courses/:id/enrollments` — 25 คะแนน 
Body (`strictObject`): `studentName` trim 1-100, `studentEmail` trim + ตัวเล็ก แล้วต้องเป็นอีเมล

* คอร์สไม่พบ/ไม่ใช่ PUBLISHED → 404
* ที่นั่งเต็ม (`enrolled >= capacity`) → **409** `COURSE_FULL`
* สมัครคอร์สนี้แล้ว → **409** `ALREADY_ENROLLED` (จะเช็คก่อน หรือจับ `P2002` ก็ได้)
* สำเร็จ → 201
```json
{ "success": true, "data": { "enrollmentId": 101, "courseId": 12, "courseCode": "DEV301", "studentName": "Erin", "studentEmail": "erin@int161.dev", "enrolledAt": "2026-12-04T10:00:00.000Z" } }
```

### 4) [GET] `/enrollments` — 15 คะแนน — **Cursor pagination**
| Query | กติกา |
|---|---|
| `studentEmail` | บังคับ, อีเมล |
| `take` | int 1-20, default 5 |
| `cursor` | enrollment id (int ≥ 1, ไม่บังคับ) เริ่ม **หลัง** id นี้ |

* เฉพาะของ `studentEmail` นี้ เรียง `id` asc (รวมคอร์สที่ ARCHIVED แล้วด้วย)
* `nextCursor` = id ของรายการสุดท้าย **ถ้ายังมีรายการถัดไป** ไม่งั้น `null` (ไม่มี `pagination` object)
```json
{ "success": true,
  "data": [ { "enrollmentId": 4, "courseId": 1, "code": "WEB101", "title": "HTML & CSS Basics", "enrolledAt": "2026-11-03T09:00:00.000Z" } ],
  "nextCursor": 5 }
```
> 💡 Prisma: `findMany({ take, skip: cursor ? 1 : 0, cursor: cursor ? { id: cursor } : undefined, orderBy: { id: 'asc' } })` ลองดึงเกินมา 1 แถวเพื่อรู้ว่ามีหน้าถัดไปไหม

### 5) [DELETE] `/enrollments/:id` — 10 คะแนน
* ถอนการสมัคร → 204 · ไม่พบ → 404 (เรียก `delete` ตรงๆ แล้วให้ `P2025` ใน error handler จัดการก็ได้) · id ผิดรูปแบบ → 400

### 6) [POST] `/courses` — 15 คะแนน
Body (`strictObject`):
| Field | กติกา |
|---|---|
| `code` | trim + **แปลงเป็นตัวใหญ่** แล้วต้องตรง `^[A-Z]{3}\d{3}$` (`"tst101"` → `"TST101"`) |
| `title` | trim 1-150 |
| `description` | string ≤ 2000 หรือ `null` (ไม่บังคับ) |
| `level` | enum |
| `price` | number 0-99999 |
| `capacity` | int 1-500 |
| `instructorId` | int ≥ 1 (ไม่มีจริง → 404) |

* สร้างเป็น `DRAFT` เสมอ คืน 201 = Detail DTO ของข้อ 2 **บวก** `"status": "DRAFT"`
* `code` ซ้ำ → 409

---

## 📊 6. เกณฑ์คะแนน
| ข้อ | รายการ | คะแนน |
|---|---|---|
| 0 | Identity | 10 |
| 1 | pagination + DTO + seatsLeft 7, search OR 5, filters 5, sort 5, 400 3 | 25 |
| 2 | Detail 7, 404 (ไม่พบ/draft/archived) 3 | 10 |
| 3 | 201 10, 400 5, 404 3, COURSE_FULL 4, ALREADY_ENROLLED 3 | 25 |
| 4 | cursor ถูกต้อง 10, filter email + 400 5 | 15 |
| 5 | 204 + ที่นั่งคืน 5, 404/400 5 | 10 |
| 6 | 201 + DRAFT 7, 404/409/400 8 | 15 |
| | **รวม** | **110** |
