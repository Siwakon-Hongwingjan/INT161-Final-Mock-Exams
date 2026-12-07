# เฉลยข้อสอบจำลอง Final 5: Shop Orders API

รัน: `npm install` → `cp .env.example .env` → `npx prisma generate` → `npm start` → `node ../tests/test-runner.mjs` = **110/110**

ส่วนที่แก้จาก template ดูตาราง "จุดที่ต้องแก้ใน template" ใน `../exam-spec.md`

## จุดสำคัญ
- **interactive transaction**: `prisma.$transaction(async tx => { ... })` ถ้า `throw` ในนี้ Prisma rollback ทุกอย่าง (test ข้อ rollback สั่ง mouse 1 + iPhone Pro 2 ชิ้น → ต้องไม่มี stock ของ mouse ถูกตัด และไม่มี order ใหม่)
- **ตัด stock แบบปลอดภัย**: `updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } })` แล้วดู `count` ถ้าเป็น 0 แปลว่าไม่พอ (ไม่ต้อง read-then-write ซึ่งมี race)
- **nested create**: `orders.create({ data: { ..., items: { create: [{ productId, quantity, unitPrice }] } }, include })`
- **array validation**: `z.array(z.strictObject({...})).min(1).max(10).refine(ไม่ซ้ำ)` error field ของ item เป็น `body.items.0.quantity` (ขึ้นต้นด้วย `body.items`)
- **status transition**: ตาราง `ALLOWED = { PENDING: ['PAID','CANCELLED'], PAID: ['SHIPPED','CANCELLED'], ... }` ไม่อยู่ในตาราง → 409; CANCELLED คืน stock ใน transaction เดียวกับการเปลี่ยนสถานะ
- **sort `-price`**: แปลงเป็น `[{ price: 'desc' }, { id: 'asc' }]`
- **ช่วงวันที่รวมทั้งวัน**: `createdAt: { gte: from 00:00Z, lt: (to + 1 วัน) 00:00Z }`
- **_count ใน list**: `itemCount` จาก `_count: { select: { items: true } }`
- **ลบสินค้าที่มี order**: FK `RESTRICT` → Prisma P2003 → error handler แปลงเป็น 409 ให้อัตโนมัติ
