# 🎬 ข้อสอบจำลอง Final 2: Cinema API
## ระดับความยาก: ⭐⭐ Beginner+ · เวลา 120 นาที · 110 คะแนน (คิดเต็ม 100)

### 👤 ข้อมูลผู้เข้าสอบ
* **Student ID:** `6812346789` · **ชื่อ:** `Practice Student` · **Secret Key:** `FX2-KEY`
* **ฐานข้อมูล:** `cinema_db` · **เนื้อหาที่วัด:** `orderBy` แบบเลือกได้, `in`, `gte/lte`, `.refine()` ข้าม field, `z.enum`, relation (`/genres/:id/movies`), exception handler, duplicate check ในโค้ด (แบบ midterm)

### ⏱️ แนะนำการแบ่งเวลา
| เวลา | งาน |
|---|---|
| 00:00-00:20 | import DB, `.env`, `db pull` + ปรับ schema, `/student-info` |
| 00:20-01:00 | ข้อ 1 GET list (filter + sort + validation) |
| 01:00-01:15 | ข้อ 2 detail, ข้อ 3 movies ของ genre |
| 01:15-01:50 | ข้อ 4 POST (404 + 409 ในโค้ด), ข้อ 5 PATCH |
| 01:50-02:00 | ข้อ 6 DELETE, รัน test runner |

---

## 🎯 1. การตั้งค่าโครงงาน (`starter/` = template ข้อสอบจริง)
`starter/` คือ `final-exam-for-6812346789` เพิ่ม `.env.example`, `npm start` และแก้ `hasNextPage` ใน `api-response.js` แล้ว

1. นำเข้าฐานข้อมูล (รันซ้ำได้ทุกเมื่อเพื่อรีเซ็ตข้อมูล)
   ```bash
   mysql -u root -p < database/init-database.sql
   ```
2. ติดตั้งและตั้งค่า
   ```bash
   cd starter
   npm install
   cp .env.example .env        # แก้ DB_PASSWORD และ DATABASE_URL ให้ตรงเครื่อง
   npx prisma db pull          # ดึง model จาก cinema_db
   npx prisma generate         # ทุกครั้งที่แก้ schema.prisma
   npm start
   ```
3. ทุก Endpoint อยู่ใต้ Base Path **`/api/6812346789`**
4. ตรวจคะแนนเอง (ต้องเปิด server ไว้ที่พอร์ต 3000): `node ../tests/test-runner.mjs`

### ⚠️ จุดที่ต้องแก้ใน template (ทำตามลำดับ)
| # | ไฟล์ | ต้องทำ |
|---|---|---|
| 1 | `app-for-6812346789.js` | import router แล้ว `app.use('/api/6812346789/...', router)`, เพิ่ม `/student-info`, **mount `errorHandler` ท้ายสุด** (template ไม่ได้ใส่ให้) |
| 2 | `api-response.js` | `starter/` แก้ `hasNextPage` ให้แล้ว แต่ template ในห้องสอบอาจยังเป็น `page >= totalPages` ซึ่ง**ผิด** ต้องเป็น `page < totalPages` · ส่ง pagination เป็น `{ page, size: limit, totalItems }` |
| 3 | `common-schema.js` | `idSchema` คืน `BigInt` → คอลัมน์ `INT` ให้ใช้ `z.coerce.number().int().positive()` |
| 4 | `common-schema.js` | `priceSchema` รับแต่ **string** และ `dateSchema` รับแต่ปี 2000 ถึงปีปัจจุบัน → ถ้าโจทย์ต่างต้องเขียนใหม่ · `paginationFields` คือ default 10, max 50 |
| 5 | `error-handler.js` | ถ้าโจทย์มี error code ธุรกิจ ให้เพิ่ม parameter ที่ 3: `AppError(status, message, errorCode)` |
| 6 | `sample-*`, `example-service.js` | เป็นโครงตัวอย่าง คัดลอก/เปลี่ยนชื่อเป็นของโจทย์ (`sample-route.js` อ้างตัวแปรที่ไม่มีจริง) |

> 💡 ใช้ได้เลยไม่ต้องแก้: `validate.js`, `prisma-client.js` (อ่านค่า `DB_*`), `json replacer`, `nonEmptyPatch`, `text()`, `booleanQuery`

---

## 🌐 2. มาตรฐาน Response (ตาม template)
```json
{ "success": true, "data": { ... } }
{ "success": true, "data": [ ... ], "pagination": { "page": 1, "size": 10, "total": 24, "totalPages": 3, "hasNextPage": true, "hasPrevPage": false } }
{ "success": false, "error": { "code": "NOT_FOUND", "message": "Book with id '99999' was not found" } }
```
query ใช้ชื่อ `limit` แต่ใน response `pagination` ใช้ชื่อ `size` · มีหรือไม่มี `timestamp` ก็ได้ (test ไม่ตรวจ)

### Validation error (400) จาก `validate.js`
`field` คือ path ของ Zod ต่อกันด้วยจุด ขึ้นต้นด้วยส่วนของ request (`body` / `params` / `query`) · ค่าที่ผ่านแล้วอยู่ใน `res.locals.input`
```json
{ "success": false, "code": "VALIDATION_FAILED", "errors": [ { "field": "query.limit", "message": "Too big: expected number to be <=50" } ] }
```

### ตาราง Status / code ที่ใช้ทั้งข้อสอบ
| Status | code | เมื่อไร |
|---|---|---|
| 400 | `VALIDATION_FAILED` | body / params / query ไม่ผ่าน Zod |
| 404 | `NOT_FOUND` | ไม่พบข้อมูล |
| 409 | (โจทย์แต่ละข้อกำหนด) | ข้อมูลชน/ซ้ำ/ผิดกฎธุรกิจ |
| 500 | `INTERNAL_SERVER_ERROR` | error อื่นๆ |

---

## 🧯 3. Exception Handler (ข้อสอบวัดตรงนี้)
route เป็น `async` ได้เลย Express 5 ส่ง error ที่ `throw` ไปที่ `errorHandler` ให้เอง ไม่ต้อง `try/catch`

| ที่มาของ error | Status | code |
|---|---|---|
| `throw new AppError(404, msg)` | 404 | `NOT_FOUND` |
| `throw new AppError(409, msg, 'MY_CODE')` | 409 | `MY_CODE` |
| Prisma `P2002` (ชน unique) | 409 | `UNIQUE_CONFLICT` |
| Prisma `P2003` (ติด foreign key) | 409 | `RELATION_CONFLICT` |
| Prisma `P2025` (ไม่พบแถวที่จะ update/delete) | 404 | `NOT_FOUND` |
| อื่นๆ | 500 | `INTERNAL_SERVER_ERROR` |

---

## 🗄️ 4. ฐานข้อมูล `cinema_db` (`genres` 1 : N `movies`)
| ตาราง `genres` | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | INT PK AI | 1 Action, 2 Comedy, 3 Drama, 4 Sci-Fi, 5 Animation |
| `name` | VARCHAR(50) | UNIQUE |

| ตาราง `movies` | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | INT PK AI | ข้อมูลตั้งต้น 30 แถว |
| `title` | VARCHAR(150) | |
| `genre_id` | INT | FK → genres(id) |
| `release_year` | INT | |
| `duration_min` | INT | |
| `rating` | DECIMAL(3,1) | 0.0-10.0 ส่งออกเป็น number |
| `age_rating` | ENUM('G','PG','PG-13','R') | DEFAULT 'PG' (`db pull` จะสร้าง enum ให้ เช่น `PG_13 @map("PG-13")`) |
| `created_at` | TIMESTAMP | ห้ามส่งออก |

> [!IMPORTANT]
> ตาราง `movies` **ไม่มี UNIQUE** ที่ `(title, release_year)` ต้องเขียนโค้ดตรวจซ้ำเอง (ไม่สนตัวพิมพ์เล็กใหญ่ ซึ่ง collation ของ MySQL ทำให้อยู่แล้ว)

---

## 📋 5. Endpoints

### 0) [GET] `/student-info` — 10 คะแนน
เหมือนข้อสอบ midterm: รับ query `ip`, `time` แล้วคืน `{ studentId, name, secretKey: "FX2-KEY", ip, time }`

### 1) [GET] `/movies` — 30 คะแนน
| Query | กติกา |
|---|---|
| `page` | int ≥ 1, default 1 |
| `limit` | int 1-20, default **5** |
| `genreId` | int ≥ 1 |
| `minYear`, `maxYear` | int 1900-2100 (ใช้ `gte` / `lte`) ถ้าส่งทั้งคู่ `minYear` ต้อง ≤ `maxYear` ไม่งั้น 400 ที่ field `query.minYear` |
| `ageRating` | คั่นด้วย comma เช่น `G,PG` แต่ละค่าต้องอยู่ใน `G, PG, PG-13, R` (ใช้ `in`) |
| `sortBy` | `id` \| `title` \| `releaseYear` \| `rating` (default `id`) |
| `order` | `asc` \| `desc` (default `asc`) |

* ค่าที่เท่ากันให้เรียง `id` จากน้อยไปมากต่อท้ายเสมอ (`orderBy: [{ [sortBy]: order }, { id: 'asc' }]`)
* Summary DTO: `id`, `title`, `releaseYear`, `rating` (number), `genre` (ชื่อ)
```json
{ "success": true, "data": [ { "id": 1, "title": "The Dark Knight", "releaseYear": 2008, "rating": 9, "genre": "Action" } ],
  "pagination": { "total": 30, "page": 1, "size": 5, "totalPages": 6, "hasNextPage": true, "hasPrevPage": false } }
```

### 2) [GET] `/movies/:id` — 10 คะแนน
```json
{ "success": true, "data": { "id": 4, "title": "Parasite", "releaseYear": 2019, "durationMin": 132, "rating": 8.5, "ageRating": "R",
  "genre": { "id": 3, "name": "Drama" } } }
```
* `ageRating` ต้องเป็นค่าเดียวกับใน DB (`"PG-13"` ไม่ใช่ `"PG_13"`) · ไม่พบ → 404 · id ผิดรูปแบบ → 400

### 3) [GET] `/genres/:id/movies` — 10 คะแนน
* query `page` (default 1), `limit` (default 5, ≤ 20) · เรียง `id` asc
* data เป็น Summary DTO ของข้อ 1 ตอบแบบ pagination envelope
* ไม่มี genre → 404 · `limit` ผิด → 400

### 4) [POST] `/movies` — 25 คะแนน 
Body (`strictObject`):
| Field | กติกา |
|---|---|
| `title` | trim, 1-150 |
| `genreId` | int ≥ 1 (ไม่มีจริง → 404) |
| `releaseYear` | int 1900-2100 |
| `durationMin` | int 1-600 |
| `rating` | number 0-10 |
| `ageRating` | `G` \| `PG` \| `PG-13` \| `R` (ไม่บังคับ, default `PG`) |

* สำเร็จ → 201 + Detail DTO
* `title` + `releaseYear` ซ้ำกับที่มีอยู่ → **409** `DUPLICATE_RESOURCE`
```json
{ "success": false, "error": { "code": "DUPLICATE_RESOURCE", "message": "Movie 'Inception' (2010) already exists" } }
```

### 5) [PATCH] `/movies/:id` — 15 คะแนน
* ทุก field ไม่บังคับ อย่างน้อย 1 field · ไม่พบ → 404
* หลังรวมค่าใหม่กับค่าเดิมแล้ว ถ้า `title`+`releaseYear` ไปซ้ำกับ **เรื่องอื่น** → 409 `DUPLICATE_RESOURCE` (ซ้ำกับตัวเองไม่นับ)

### 6) [DELETE] `/movies/:id` — 10 คะแนน
* สำเร็จ → 204 · ไม่พบ → 404 · id ผิดรูปแบบ → 400

---

## 📊 6. เกณฑ์คะแนน
| ข้อ | รายการ | คะแนน |
|---|---|---|
| 0 | Identity | 10 |
| 1 | pagination 8, DTO 5, filter 6, sort 6, validation 5 | 30 |
| 2 | Detail 7, 404/400 3 | 10 |
| 3 | pagination + DTO 7, 404/400 3 | 10 |
| 4 | 201 10, 400 8, 404 genre + 409 duplicate 7 | 25 |
| 5 | 200 update 10, 409/404 5 | 15 |
| 6 | 204 5, 404/400 5 | 10 |
| | **รวม** | **110** |
