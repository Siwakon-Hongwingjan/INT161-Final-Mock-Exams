# เฉลยข้อสอบจำลอง Final 2: Cinema API

รัน: `npm install` → `cp .env.example .env` → `npx prisma generate` → `npm start` → `node ../tests/test-runner.mjs` = **110/110**

ส่วนที่แก้จาก template ดูตาราง "จุดที่ต้องแก้ใน template" ใน `../exam-spec.md`

## จุดสำคัญ
- **enum ที่มี `-`**: `db pull` สร้าง `PG_13 @map("PG-13")` → Prisma ใช้ค่า `PG_13` แต่ API ต้องรับ/ส่ง `"PG-13"` ต้องแปลงสองทาง (`toDb` / `fromDb` ใน service)
- **comma list**: `z.string().transform(s => s.split(',')).pipe(z.array(z.enum([...])))` แล้ว `where.ageRating = { in: [...] }`
- **refine ข้ามหลาย field**: `.refine(q => q.minYear <= q.maxYear, { path: ['minYear'] })` → field ใน errors เป็น `query.minYear`
- **sort แบบเลือกได้**: `orderBy: [{ [sortBy]: order }, { id: 'asc' }]` ใส่ `id` ต่อท้ายให้ผลคงที่เวลาค่าเท่ากัน (test เช็ค tie-break)
- **ช่วงปี**: `{ gte: minYear, lte: maxYear }` ส่ง `undefined` ได้ Prisma จะไม่ใส่เงื่อนไขนั้น
- **duplicate check ในโค้ด** (ไม่มี UNIQUE ใน DB แบบ midterm): `findFirst({ where: { title, releaseYear } })`
  - collation `utf8mb4_unicode_ci` ทำให้ `'inception' = 'Inception'` อยู่แล้ว
  - ตอน PATCH ต้องรวมค่าเดิมกับค่าใหม่ก่อน และตัดตัวเองออกด้วย `NOT: { id }`
- **relation**: `/genres/:id/movies` ต้องเช็คว่ามี genre ก่อน (404) ไม่งั้นจะได้ list ว่าง 200
