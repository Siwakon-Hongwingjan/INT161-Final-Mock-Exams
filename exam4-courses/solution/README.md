# เฉลยข้อสอบจำลอง Final 4: Online Course API

รัน: `npm install` → `cp .env.example .env` → `npx prisma generate` → `npm start` → `node ../tests/test-runner.mjs` = **110/110**

ส่วนที่แก้จาก template ดูตาราง "จุดที่ต้องแก้ใน template" ใน `../exam-spec.md`

## จุดสำคัญ
- **OR หลาย field**: `where.OR = [{ title: { contains: q } }, { description: { contains: q } }, { code: { contains: q } }]` รวมกับเงื่อนไขอื่น (`status: 'PUBLISHED'`, `level: { in }`) แบบ AND อัตโนมัติ
- **free=true/false**: `price: 0` หรือ `price: { gt: 0 }`
- **_count**: `select: { capacity: true, _count: { select: { enrollments: true } } }` → `seatsLeft = capacity - _count.enrollments`
- **ซ่อน DRAFT/ARCHIVED**: ใช้ `findFirst({ where: { id, status: 'PUBLISHED' } })` แทน `findUnique` (findUnique รับแต่ field unique)
- **composite unique**: `@@unique([courseId, studentEmail])` → Prisma สร้างคีย์ `courseId_studentEmail` ใช้กับ `findUnique`
- **P2025**: `delete` แถวที่ไม่มี → error handler ตอบ 404 ให้ ไม่ต้อง `findUnique` ก่อน
- **ลำดับเช็คตอน enroll**: 404 (ไม่มี/ไม่ publish) → 409 ALREADY_ENROLLED → 409 COURSE_FULL
- **cursor pagination**:
  ```js
  findMany({ take: take + 1, ...(cursor && { cursor: { id: cursor }, skip: 1 }), orderBy: { id: 'asc' } })
  nextCursor = rows.length > take ? rows[take - 1].id : null
  ```
  ดึงเกิน 1 แถวเพื่อรู้ว่ามีหน้าถัดไปจริงไหม (ถ้าเหลือพอดี `take` แถว ต้องได้ `null`)
- **Zod transform ก่อน validate**: `z.string().trim().toUpperCase().regex(...)` → `" tst101 "` กลายเป็น `"TST101"` แล้วค่อยตรวจ
- `description` เป็น `TEXT NULL` → `.nullable().optional()` และส่งออกเป็น `null` ถ้าไม่ได้ส่งมา
