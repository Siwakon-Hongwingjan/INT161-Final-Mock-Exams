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

<!-- COMMON-NOAUTH -->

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
