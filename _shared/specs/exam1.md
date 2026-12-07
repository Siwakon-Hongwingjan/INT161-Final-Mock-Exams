# 📚 ข้อสอบจำลอง Final 1: Library API
## ระดับความยาก: ⭐ Beginner · เวลา 120 นาที · 110 คะแนน (คิดเต็ม 100)

### 👤 ข้อมูลผู้เข้าสอบ
* **Student ID:** `6812346789` · **ชื่อ:** `Practice Student` · **Secret Key:** `FX1-KEY`
* **ฐานข้อมูล:** `library_db` · **เนื้อหาที่วัด:** Prisma CRUD, Zod validation, JWT authenticate + authorize, filtering + pagination

### ⏱️ แนะนำการแบ่งเวลา
| เวลา | งาน |
|---|---|
| 00:00-00:20 | import DB, `.env`, `db pull` + ปรับ schema, `/student-info` |
| 00:20-00:50 | ข้อ 1 GET list (pagination + filter + Summary DTO + validation) |
| 00:50-01:05 | ข้อ 2 GET detail (include author) |
| 01:05-01:40 | `authenticate` / `authorize` + ข้อ 3 POST |
| 01:40-02:00 | ข้อ 4 PUT, ข้อ 5 DELETE, รัน test runner |

<!-- COMMON -->

---

## 🗄️ 4. ฐานข้อมูล `library_db` (`authors` 1 : N `books`)
| ตาราง `authors` | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | INT PK AI | |
| `name` | VARCHAR(100) | UNIQUE |
| `nationality` | VARCHAR(50) | |
| `birth_year` | INT NULL | |

| ตาราง `books` | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | INT PK AI | ข้อมูลตั้งต้น 24 แถว (id 1-24) |
| `isbn` | CHAR(13) | UNIQUE |
| `title` | VARCHAR(200) | |
| `author_id` | INT | FK → authors(id) |
| `price` | DECIMAL(8,2) | Prisma คืนเป็น `Decimal` ต้องแปลงเป็น number ก่อนส่ง |
| `published_year` | INT | |
| `stock` | INT | DEFAULT 0 |
| `created_at` | TIMESTAMP | ห้ามส่งออกใน response |

> 💡 หลัง `db pull` ให้ปรับชื่อ field เป็น camelCase ด้วย `@map` เช่น `authorId Int @map("author_id")` และตั้งชื่อ relation ให้อ่านง่าย (`author authors @relation(...)`)

---

## 📋 5. Endpoints

### 0) [GET] `/student-info` — 10 คะแนน (ไม่ต้องใช้ token)
รับ query `ip` และ `time` แล้วคืนค่ากลับใน `data`
```json
{ "success": true, "data": { "studentId": "6812346789", "name": "Practice Student", "secretKey": "FX1-KEY", "ip": "127.0.0.1", "time": "2026-12-04T10:00:00.000Z" } }
```

### 1) [GET] `/books` — 25 คะแนน (ไม่ต้องใช้ token)
| Query | กติกา |
|---|---|
| `page` | จำนวนเต็ม ≥ 1, default `1` |
| `limit` | จำนวนเต็ม 1-50, default `10` |
| `authorId` | จำนวนเต็ม ≥ 1 (ไม่บังคับ) กรอง `author_id` ตรงกัน |
| `q` | ข้อความ 1-50 ตัว (ไม่บังคับ) กรอง `title` ที่ **มีคำนี้อยู่** (`contains`) |

* เรียงตาม `id` จากน้อยไปมาก, query ผิดกติกา → **400**
* Summary DTO: `id`, `isbn`, `title`, `price` (number), `author` (ชื่อผู้แต่งเป็น string)
```json
{ "success": true,
  "data": [ { "id": 1, "isbn": "9780099448822", "title": "Norwegian Wood", "price": 395, "author": "Haruki Murakami" } ],
  "pagination": { "total": 24, "page": 1, "size": 5, "totalPages": 5, "hasNextPage": true, "hasPrevPage": false } }
```

### 2) [GET] `/books/:id` — 15 คะแนน (ไม่ต้องใช้ token)
* `id` ไม่ใช่จำนวนเต็มบวก → 400 · ไม่พบ → 404 `NOT_FOUND`
```json
{ "success": true, "data": { "id": 6, "isbn": "9780451524935", "title": "1984", "price": 299, "publishedYear": 1949, "stock": 20,
  "author": { "id": 2, "name": "George Orwell", "nationality": "British" } } }
```

### 3) [POST] `/books` — 25 คะแนน (🔐 ต้อง login, role อะไรก็ได้)
Body (`strictObject` ห้ามมี field อื่น):
| Field | กติกา |
|---|---|
| `isbn` | string ตัวเลข 13 หลักพอดี |
| `title` | string, trim แล้วยาว 1-200 |
| `authorId` | จำนวนเต็ม ≥ 1 |
| `price` | number 0-99999.99 |
| `publishedYear` | จำนวนเต็ม 1450 ถึงปีปัจจุบัน |
| `stock` | จำนวนเต็ม ≥ 0 (ไม่บังคับ, ไม่ส่งมาใช้ default ของ DB) |

* สำเร็จ → **201** คืน Detail DTO แบบข้อ 2
* `authorId` ไม่มีอยู่จริง → **404** `NOT_FOUND` (ต้องเช็คเอง templateแปลง P2003 เป็น 409)
* `isbn` ซ้ำ → **409** (code อะไรก็ได้)

### 4) [PUT] `/books/:id` — 15 คะแนน (🔐 ต้อง login)
* Body เหมือนข้อ 3 แต่ **ทุก field ไม่บังคับ** และต้องมีอย่างน้อย 1 field (`{}` → 400)
* สำเร็จ → 200 คืน Detail DTO · ไม่พบ → 404

### 5) [DELETE] `/books/:id` — 20 คะแนน (🔐 role `admin` เท่านั้น)
* ไม่มี token → 401 · ไม่ใช่ admin → 403 `FORBIDDEN`
* สำเร็จ → **204 No Content** · ไม่พบ → 404

---

## 📊 6. เกณฑ์คะแนน
| ข้อ | รายการ | คะแนน |
|---|---|---|
| 0 | Identity | 10 |
| 1 | pagination 10, Summary DTO 5, filter 5, query validation 5 | 25 |
| 2 | Detail DTO 10, 404/400 5 | 15 |
| 3 | 401 cases 5, 201 Created 10, 400 cases 5, 404 author + 409 isbn 5 | 25 |
| 4 | 200 update 10, 404/401/400 5 | 15 |
| 5 | 401 5, 403 5, 204 + ลบจริง 5, 404 5 | 20 |
| | **รวม** | **110** |
