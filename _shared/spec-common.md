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
   npx prisma db pull          # ดึง model จาก __DB_NAME__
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
