# เฉลยข้อสอบจำลอง Final 6: Team Tasks API

รัน: `npm install` → คัดลอก `../starter/.env.example` เป็น `.env` → `npx prisma generate` → `npm start` → `node ../tests/test-runner.mjs` = **110/110**

## จุดสำคัญ
- ค่า `undefined` ใน `where` = ไม่ใส่เงื่อนไข จึงไม่ต้องเขียน `if` ใน filter ธรรมดา
- `every` นับคนที่ไม่มี task ด้วย (ไม่มี task ที่ผิดเงื่อนไข) ถ้าไม่ต้องการ ให้เพิ่ม `some: {}`
- `isNot` บน relation ที่ null ได้ จะนับคนที่ไม่มีทีมด้วย
- `connect` ไปหา id ที่ไม่มี → `P2025` → 404
- `createMany` / `deleteMany` คืน `{ count }` ไม่คืนแถวข้อมูล
- `aggregate` บนข้อมูลว่าง: `_count` = 0, `_sum`/`_avg`/`_min`/`_max` = `null`
