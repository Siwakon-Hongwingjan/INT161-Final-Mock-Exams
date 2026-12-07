# เฉลยข้อสอบจำลอง Final 3: Hotel Booking API

รัน: `npm install` → `cp .env.example .env` → `npx prisma generate` → `npm start` → `node ../tests/test-runner.mjs` = **110/110**

ส่วนที่แก้จาก template ดูตาราง "จุดที่ต้องแก้ใน template" ใน `../exam-spec.md`

## จุดสำคัญ
- **BigInt**: id เป็น `BIGINT` → Prisma คืน `bigint` → `app.set("json replacer", ...)` แปลงเป็น string ให้ทุก response
  - params ใช้ `z.coerce.bigint().positive()`, body `roomId` รับเป็น number แล้ว `BigInt(roomId)` ก่อน query
- **DATE**: Prisma คืน `Date` เวลา 00:00 UTC → ส่งออกด้วย `d.toISOString().slice(0, 10)`; ตอนบันทึกใช้ `new Date('YYYY-MM-DDT00:00:00.000Z')`
- **overlap** (หัวใจของข้อ): ช่วง `[in, out)` ซ้อนกันเมื่อ
  ```js
  where: { roomId, status: 'CONFIRMED', checkIn: { lt: newCheckOut }, checkOut: { gt: newCheckIn } }
  ```
  ใช้ `lt`/`gt` (ไม่ใช่ `lte`/`gte`) เพื่อให้ออกวันเดียวกับที่อีกคนเข้าไม่ถือว่าซ้อน
- **refine วันที่**: `checkOut > checkIn` และ ≤ 14 คืน ใช้ `path: ['checkOut']` ทั้งคู่ (ใช้ schema ร่วมกันระหว่าง query availability กับ body booking)
- **filter ข้าม relation**: `where.room = { type: { in: [...] } }`
- **relation พร้อมเงื่อนไข**: `include: { bookings: { where: { status: 'CONFIRMED' }, orderBy: { checkIn: 'asc' }, select } }`
- error code ธุรกิจ: `new AppError(409, msg, 'ROOM_UNAVAILABLE')` (เพิ่ม parameter ที่ 3 ใน AppError)
