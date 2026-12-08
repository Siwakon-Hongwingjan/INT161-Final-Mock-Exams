# 👥 ข้อสอบจำลอง Final 6: Team Tasks API
## ระดับความยาก: ⭐⭐ (ฝึก operator ของ Prisma) · เวลา 90 นาที · 110 คะแนน (คิดเต็ม 100)

### 👤 ข้อมูลผู้เข้าสอบ
* **Student ID:** `6812346789` · **ชื่อ:** `Practice Student` · **Secret Key:** `FX6-KEY`
* **ฐานข้อมูล:** `team_db` · **เนื้อหาที่วัด:** `some` `every` `none` `is` `isNot` `startsWith` `endsWith` `notIn` `not` `connect` `upsert` `createMany` `deleteMany` `aggregate` `groupBy`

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
   npx prisma db pull          # ดึง model จาก team_db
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

## 🗄️ 4. ฐานข้อมูล `team_db`
`teams` 1 : N `members` 1 : N `tasks` (member ไม่มีทีมก็ได้)

| ตาราง | คอลัมน์ |
|---|---|
| `teams` | `id`, `name` UNIQUE (1 Backend, 2 Frontend, 3 QA) |
| `members` | `id`, `email` UNIQUE, `name`, `role` ENUM(`LEAD`,`DEV`,`QA`), `salary` DECIMAL, `team_id` **NULL ได้** (id 1-8) |
| `tasks` | `id`, `title`, `status` ENUM(`TODO`,`DOING`,`DONE`), `points`, `member_id` |

---

## 📋 5. Endpoints
**Member DTO:** `{ "id": 1, "email": "anan@int161.dev", "name": "Anan", "role": "LEAD", "salary": 60000, "team": "Backend" }` (ไม่มีทีม → `"team": null`)

ทุก list เรียง `id` asc · `page`, `limit` default 1 / 10, limit ≤ 50

### 0) [GET] `/student-info` — 10 คะแนน
คืน `{ studentId, name, secretKey: "FX6-KEY", ip, time }` จาก query `ip`, `time`

### 1) [GET] `/members` — 20 คะแนน (filter ธรรมดา ส่งหลายตัวพร้อมกันได้)
| Query | กติกา | ใช้ |
|---|---|---|
| `namePrefix` | ชื่อขึ้นต้นด้วย | `startsWith` |
| `emailDomain` | email ลงท้ายด้วย เช่น `@corp.co.th` | `endsWith` |
| `excludeIds` | comma list เช่น `1,2,3` | `notIn` |
| `excludeRole` | `LEAD` / `DEV` / `QA` | `not` |

### 2) [GET] `/members/by-relation` — 25 คะแนน (filter ข้าม relation)
| Query | กติกา | ใช้ |
|---|---|---|
| `anyTask` | มี task สถานะนี้อย่างน้อย 1 | `some` |
| `allTasks` | ทุก task เป็นสถานะนี้ (**คนไม่มี task นับด้วย**) | `every` |
| `noTask` | ไม่มี task สถานะนี้เลย | `none` |
| `team` | อยู่ทีมชื่อนี้ | `is` |
| `notTeam` | ไม่ได้อยู่ทีมชื่อนี้ (**คนไม่มีทีมนับด้วย**) | `isNot` |

มี pagination และคืน Member DTO เหมือนข้อ 1

### 3) [POST] `/members` — 15 คะแนน
body `strictObject`: `email` (trim + ตัวเล็ก), `name` 1-100, `role`, `salary` 0-9999999, `teamId` (ไม่บังคับ)
* ผูกทีมด้วย **`connect`** · ทีมไม่มีจริง → 404 · email ซ้ำ → 409 · สำเร็จ → 201 + Member DTO

### 4) [PUT] `/members/:email` — 10 คะแนน
body `strictObject`: `name`, `role`, `salary`, `teamId` (ไม่บังคับ)
* มี email นี้แล้ว → แก้ไข · ยังไม่มี → สร้าง (**`upsert`**) · ทั้งสองกรณีตอบ 200 + Member DTO · email ผิดรูปแบบ → 400

### 5) [POST] `/members/:id/tasks` — 10 คะแนน
```json
{ "tasks": [ { "title": "A", "points": 3 }, { "title": "B", "points": 5, "status": "DONE" } ] }
```
* `tasks` 1-10 รายการ, `title` 1-150, `points` int 1-20, `status` default `TODO`
* ใช้ **`createMany`** → 201 `{ "created": 2 }` · ไม่มี member → 404

### 6) [DELETE] `/members/:id/tasks` — 5 คะแนน
* query `status` (ไม่บังคับ) ไม่ส่ง = ลบทุก task ของคนนั้น
* ใช้ **`deleteMany`** → 200 `{ "deleted": 1 }` · ไม่มี member → 404

### 7) [GET] `/stats/salary` — 8 คะแนน
* query `teamId` (ไม่บังคับ) ใช้ **`aggregate`**
* `{ "count": 3, "total": 145000, "average": 48333.33, "min": 40000, "max": 60000 }` (average ปัด 2 ตำแหน่ง)
* ไม่มีใครเลย → `count: 0` ที่เหลือเป็น `null`

### 8) [GET] `/stats/tasks` — 7 คะแนน
* ใช้ **`groupBy`** ตาม `status` เรียงตาม status (TODO, DOING, DONE)
* `[ { "status": "TODO", "count": 5, "points": 11 }, ... ]`

---

## 📊 6. เกณฑ์คะแนน
| ข้อ | รายการ | คะแนน |
|---|---|---|
| 0 | Identity | 10 |
| 1 | filters 15, 400 5 | 20 |
| 2 | some/every/none 15, is/isNot 10 | 25 |
| 3 | 201 8, 404/409/400 7 | 15 |
| 4 | upsert | 10 |
| 5 | createMany | 10 |
| 6 | deleteMany | 5 |
| 7 | aggregate | 8 |
| 8 | groupBy | 7 |
| | **รวม** | **110** |
