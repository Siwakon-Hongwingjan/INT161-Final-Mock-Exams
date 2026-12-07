# 🏨 ข้อสอบจำลอง Final 3: Hotel Booking API
## ระดับความยาก: ⭐⭐⭐ Intermediate · เวลา 120 นาที · 110 คะแนน (คิดเต็ม 100)

### 👤 ข้อมูลผู้เข้าสอบ
* **Student ID:** `6812346789` · **ชื่อ:** `Practice Student` · **Secret Key:** `FX3-KEY`
* **ฐานข้อมูล:** `hotel_db` · **เนื้อหาที่วัด:** `BigInt` id + json replacer, `DATE`, `boolean` query, เงื่อนไขช่วงวันซ้อนกัน (`lt`/`gt`), `.refine()` วันที่, filter ข้าม relation, nested `select` พร้อม `where`/`orderBy`, exception handler

### ⏱️ แนะนำการแบ่งเวลา
| เวลา | งาน |
|---|---|
| 00:00-00:20 | import DB, `.env`, `db pull`, `/student-info` |
| 00:20-00:45 | ข้อ 1 GET rooms |
| 00:45-01:05 | ข้อ 2 availability (หัวใจของข้อนี้: เงื่อนไข overlap) |
| 01:05-01:35 | ข้อ 3 POST booking |
| 01:35-02:00 | ข้อ 4 GET bookings, ข้อ 5 ห้อง + bookings, ข้อ 6 cancel |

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
   npx prisma db pull          # ดึง model จาก hotel_db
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

## 🗄️ 4. ฐานข้อมูล `hotel_db` (`rooms` 1 : N `bookings`)
| ตาราง `rooms` | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | **BIGINT** PK AI | 12 ห้อง (id 1-12) |
| `room_no` | VARCHAR(10) | UNIQUE เช่น `'301'` |
| `type` | ENUM('STANDARD','DELUXE','SUITE') | |
| `price_per_night` | DECIMAL(10,2) | |
| `capacity` | INT | จำนวนผู้เข้าพักสูงสุด |
| `is_active` | BOOLEAN | ห้อง 4 และ 12 ปิดปรับปรุง (`false`) |

| ตาราง `bookings` | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | **BIGINT** PK AI | 10 รายการ (id 1-10) ของ `alice`, `bob`, `carol` |
| `room_id` | BIGINT | FK → rooms(id) |
| `guest_name` | VARCHAR(100) | ชื่อผู้จอง (รับจาก body) |
| `check_in`, `check_out` | DATE | `check_out` คือวันออก ไม่นับเป็นคืนที่พัก |
| `guests` | INT | |
| `status` | ENUM('CONFIRMED','CANCELLED') | DEFAULT `CONFIRMED` |

> [!IMPORTANT]
> * id ทุกตัวเป็น **BigInt** → ใน JSON ต้องเป็น **string** เช่น `"id": "9"` (ใช้ `json replacer` ที่มีใน `app-for-6812346789.js` อยู่แล้ว) แต่ใน request body `roomId` ส่งมาเป็น number
> * วันที่ใน response เป็น string `YYYY-MM-DD`
> * **การจองซ้อนกัน:** ช่วง `[checkIn, checkOut)` ของ 2 รายการซ้อนกันเมื่อ `existing.checkIn < new.checkOut` **และ** `existing.checkOut > new.checkIn` (นับเฉพาะ `CONFIRMED`) ออกวันเดียวกับที่อีกคนเข้า **ไม่ถือว่าซ้อน**

---

## 📋 5. Endpoints
**Booking DTO** (ใช้ในข้อ 3-6)
```json
{ "id": "100", "roomId": "9", "roomNo": "301", "guestName": "dave", "checkIn": "2027-03-06", "checkOut": "2027-03-08",
  "nights": 2, "guests": 2, "totalPrice": 9000, "status": "CONFIRMED" }
```
`nights` = จำนวนวันระหว่าง checkIn กับ checkOut, `totalPrice` = `pricePerNight × nights` (number)

### 0) [GET] `/student-info` — 10 คะแนน
คืน `{ studentId, name, secretKey: "FX3-KEY", ip, time }` จาก query `ip`, `time`

### 1) [GET] `/rooms` — 20 คะแนน
| Query | กติกา |
|---|---|
| `page`, `limit` | default 1 / 10, limit ≤ 20 |
| `type` | comma list ของ `STANDARD, DELUXE, SUITE` |
| `minPrice`, `maxPrice` | number ≥ 0 (gte/lte ของ `price_per_night`) |
| `minCapacity` | int ≥ 1 (`capacity` ≥ ค่านี้) |
| `active` | `true` \| `false` เท่านั้น |

เรียง `id` asc · DTO: `{ "id": "1", "roomNo": "101", "type": "STANDARD", "pricePerNight": 1200, "capacity": 2, "isActive": true }`

### 2) [GET] `/rooms/:id/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD` — 15 คะแนน
* ทั้งสอง query บังคับ, รูปแบบ ISO date, `checkOut` ต้องหลัง `checkIn` (ไม่งั้น 400 field `query.checkOut`)
* ไม่พบห้อง → 404 · ห้อง `isActive=false` → `available: false`
```json
{ "success": true, "data": { "roomId": "9", "roomNo": "301", "checkIn": "2027-03-06", "checkOut": "2027-03-08", "nights": 2, "available": true, "totalPrice": 9000 } }
```

### 3) [POST] `/bookings` — 25 คะแนน 
Body (`strictObject`): `guestName` trim 1-100, `roomId` int ≥ 1, `checkIn` / `checkOut` ISO date, `guests` int 1-10
* `checkOut` ต้องหลัง `checkIn` และพักได้ไม่เกิน 14 คืน → ไม่งั้น 400 ที่ field `body.checkOut`
* ห้องไม่มีจริง → 404
* `guests` > `capacity` → **409** `CAPACITY_EXCEEDED`
* ห้องปิด หรือช่วงวันซ้อนกับการจอง `CONFIRMED` → **409** `ROOM_UNAVAILABLE`
* สำเร็จ → 201 + Booking DTO 

### 4) [GET] `/bookings` — 15 คะแนน
| Query | กติกา |
|---|---|
| `page`, `limit` | default 1 / 10, ≤ 20 |
| `guestName` | ตรงทั้งชื่อ (1-100 ตัว) |
| `status` | `CONFIRMED` \| `CANCELLED` |
| `roomType` | comma list ของ `STANDARD, DELUXE, SUITE` (กรองผ่าน relation `room`) |

เรียง `checkIn` asc แล้ว `id` asc · ตอบแบบ pagination envelope

### 5) [GET] `/rooms/:id` — 10 คะแนน
ข้อมูลห้อง (DTO ข้อ 1) + `bookings` เฉพาะ `CONFIRMED` เรียง `checkIn` asc
```json
{ "id": "5", "roomNo": "201", "type": "DELUXE", "pricePerNight": 2200, "capacity": 2, "isActive": true,
  "bookings": [ { "id": "3", "guestName": "alice", "checkIn": "2027-02-01", "checkOut": "2027-02-05" } ] }
```
ไม่พบ → 404 · id ผิดรูปแบบ → 400

### 6) [PATCH] `/bookings/:id/cancel` — 15 คะแนน (ไม่มี body)
* เปลี่ยน `status` เป็น `CANCELLED` คืน 200 + Booking DTO
* ยกเลิกแล้วซ้ำ → **409** `ALREADY_CANCELLED` · ไม่พบ → 404 · id ผิดรูปแบบ → 400

---

## 📊 6. เกณฑ์คะแนน
| ข้อ | รายการ | คะแนน |
|---|---|---|
| 0 | Identity | 10 |
| 1 | pagination + DTO (id string) 8, filters 8, 400 4 | 20 |
| 2 | overlap ถูก 10, 404/400 5 | 15 |
| 3 | 201 10, 400 8, 409/404 7 | 25 |
| 4 | filters 10, pagination + 400 5 | 15 |
| 5 | room + bookings 7, 404/400 3 | 10 |
| 6 | cancel 200 + ห้องว่างอีกครั้ง 8, 409/404/400 7 | 15 |
| | **รวม** | **110** |
