# เฉลยข้อสอบจำลอง Final 1: Library API

รัน: `npm install` → `cp .env.example .env` → `npx prisma generate` → `npm start` → `node ../tests/test-runner.mjs` = **110/110**

ส่วนที่แก้จาก template ดูตาราง "จุดที่ต้องแก้ใน template" ใน `../exam-spec.md`

## จุดที่ควรจำ
- `price` เป็น `Decimal` ของ Prisma → JSON ออกมาเป็น string ต้อง `Number(price)` ใน DTO
- `select` ซ้อน relation (`author: { select: { name: true } }`) แล้ว map เป็น string เอง
- นับ `total` ด้วย `count({ where })` ด้วย where **เดียวกัน** กับ `findMany` (ใช้ `$transaction([...])` ส่งพร้อมกัน)
- body ใช้ `z.number()` (ไม่ coerce) ส่วน query/params ใช้ `z.coerce.number()` เพราะเป็น string เสมอ
- `strictObject` ทำให้ field แปลก (`isAdmin`) → 400
- `authorId` ไม่มีจริง: โครงอาจารย์แปลง P2003 เป็น 409 แต่โจทย์ต้องการ 404 → `findUnique` เช็คก่อนเอง
- ลำดับ middleware: `authenticate` (401) → `authorize('admin')` (403) → `validate` (400) → handler
- PUT แบบ partial: `schema.partial().refine(มีอย่างน้อย 1 field)`
