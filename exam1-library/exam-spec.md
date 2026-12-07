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

---

## 🎯 1. การตั้งค่าโครงงาน (`starter/` = template ข้อสอบจริง)
`starter/` คือ `final-exam-for-6812346789` เพิ่ม `jose` (สำหรับ auth), `.env.example`, `npm start` และแก้ `hasNextPage` ใน `api-response.js` แล้ว

1. นำเข้าฐานข้อมูล (รันซ้ำได้ทุกเมื่อเพื่อรีเซ็ตข้อมูล)
   ```bash
   mysql -u root -p < database/init-database.sql
   ```
2. ติดตั้งและตั้งค่า
   ```bash
   cd starter
   npm install
   cp .env.example .env        # แก้ DB_PASSWORD และ DATABASE_URL ให้ตรงเครื่อง
   npx prisma db pull          # ดึง model จาก library_db
   npx prisma generate         # ทุกครั้งที่แก้ schema.prisma
   npm start
   ```
3. ทุก Endpoint อยู่ใต้ Base Path **`/api/6812346789`**
4. ตรวจคะแนนเอง (ต้องเปิด server ไว้ที่พอร์ต 3000): `node ../tests/test-runner.mjs`
5. สร้าง token ไว้ลองใน Postman: `node ../tests/make-token.mjs admin` หรือ `node ../tests/make-token.mjs member u-alice alice`

### ⚠️ จุดที่ต้องแก้ใน template (ทำตามลำดับ)
| # | ไฟล์ | ต้องทำ |
|---|---|---|
| 1 | `app-for-6812346789.js` | import router แล้ว `app.use('/api/6812346789/...', router)`, เพิ่ม `/student-info`, **mount `errorHandler` ท้ายสุด** (template ไม่ได้ใส่ให้) |
| 2 | `api-response.js` | `starter/` แก้ `hasNextPage` ให้แล้ว แต่ template ในห้องสอบอาจยังเป็น `page >= totalPages` ซึ่ง**ผิด** ต้องเป็น `page < totalPages` · ส่ง pagination เป็น `{ page, size: limit, totalItems }` |
| 3 | `common-schema.js` | `idSchema` คืน `BigInt` → คอลัมน์ `INT` ให้ใช้ `z.coerce.number().int().positive()` |
| 4 | `common-schema.js` | `priceSchema` รับแต่ **string** และ `dateSchema` รับแต่ปี 2000 ถึงปีปัจจุบัน → ถ้าโจทย์ต่างต้องเขียนใหม่ · `paginationFields` คือ default 10, max 50 |
| 5 | `error-handler.js` | ถ้าโจทย์มี error code ธุรกิจ ให้เพิ่ม parameter ที่ 3: `AppError(status, message, errorCode)` |
| 6 | `middlewares/auth.js` | **ไม่มีใน template ต้องเขียนเอง** (หัวข้อ 3) |
| 7 | `sample-*`, `example-service.js` | เป็นโครงตัวอย่าง คัดลอก/เปลี่ยนชื่อเป็นของโจทย์ (`sample-route.js` อ้างตัวแปรที่ไม่มีจริง) |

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
| 401 | `UNAUTHORIZED` | ไม่มี `Authorization`, รูปแบบไม่ใช่ `Bearer <token>`, token ผิด/หมดอายุ/issuer หรือ audience ไม่ตรง |
| 403 | `FORBIDDEN` | token ถูกต้องแต่ role ไม่พอ หรือไม่ใช่เจ้าของข้อมูล |
| 404 | `NOT_FOUND` | ไม่พบข้อมูล |
| 409 | (โจทย์แต่ละข้อกำหนด) | ข้อมูลชน/ซ้ำ/ผิดกฎธุรกิจ |
| 500 | `INTERNAL_SERVER_ERROR` | error อื่นๆ |

---

## 🔐 3. Authentication ด้วย `jose`
ใช้ **HS256 + secret ใน `.env`** เพื่อให้ทดสอบ offline ได้ โครงสร้าง token เหมือน Keycloak
```json
{ "iss": "https://auth.int161.local/realms/mock", "aud": "int161-api", "sub": "u-alice", "typ": "Bearer",
  "iat": 1764835200, "exp": 1764838800, "preferred_username": "alice", "realm_access": { "roles": ["member"] } }
```
middleware `authenticate` ต้อง
1. อ่าน `Authorization: Bearer <token>` (ไม่มีหรือผิดรูปแบบ → 401)
2. `jwtVerify` ด้วย secret, ตรวจ `issuer`, `audience`, `algorithms: ['HS256']`, `requiredClaims: ['sub','exp','iat']` และ `payload.typ === 'Bearer'` (ไม่ผ่าน → 401)
3. เก็บ `req.user = payload` แล้ว `next()`

middleware `authorize(...roles)` อ่าน role จาก `req.user.realm_access.roles` (มีอย่างน้อย 1 role ที่อนุญาต → ผ่าน, ไม่งั้น 403)

```js
import { jwtVerify } from 'jose'
const secret = new TextEncoder().encode(process.env.JWT_SECRET)
const { payload } = await jwtVerify(token, secret, { issuer, audience, algorithms: ['HS256'], requiredClaims: ['sub', 'exp', 'iat'] })
```
> ถ้าห้องสอบใช้ Keycloak จริง เปลี่ยนเป็น `jwtVerify(token, createRemoteJWKSet(new URL(jwksUrl)), { issuer, audience, algorithms: ['RS256'] })`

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
