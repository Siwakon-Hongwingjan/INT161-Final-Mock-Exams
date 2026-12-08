# ข้อสอบจำลอง Final INT161 (6 ชุด)

ใช้ **template ข้อสอบจริง** (`../final-exam-for-6812346789`) เป็นโครงหลัก: Prisma 7, Zod, pagination, filtering, relations, validation, exception handler · **ชุด 2-6 ไม่มี auth** (ชุด 1 ยังมี) · test runner ให้คะแนน 110 (คิดเต็ม 100)

| ชุด | เรื่อง | ระดับ | เนื้อหาเด่น |
|---|---|---|---|
| [exam1-library](exam1-library/exam-spec.md) | Library | ⭐ | CRUD + pagination + filter, Decimal→number, 400/401/403/404/409 |
| [exam2-cinema](exam2-cinema/exam-spec.md) | Cinema | ⭐⭐ | sort เลือกได้, `in`, refine ข้าม field, enum `PG-13`, duplicate check ในโค้ด, `/genres/:id/movies` |
| [exam3-hotel](exam3-hotel/exam-spec.md) | Hotel booking | ⭐⭐⭐ | BigInt, DATE, ช่วงวันซ้อน, filter ข้าม relation, relation มี `where` |
| [exam4-courses](exam4-courses/exam-spec.md) | Online course | ⭐⭐⭐⭐ | OR search, `_count`, cursor pagination, composite unique, `P2025`, ที่นั่งเต็ม |
| [exam5-shop](exam5-shop/exam-spec.md) | Shop orders | ⭐⭐⭐⭐⭐ | `$transaction` + rollback, nested create, array validation, state machine |
| [exam6-team](exam6-team/exam-spec.md) | Team tasks | ⭐⭐ | ฝึก operator: `some` `every` `none` `is` `isNot` `startsWith` `endsWith` `notIn` `not` `connect` `upsert` `createMany` `deleteMany` `aggregate` `groupBy` |

## วิธีฝึก (ทุกชุดเหมือนกัน)
```bash
cd exam1-library
mysql -u root -p < database/init-database.sql   # รันซ้ำเพื่อรีเซ็ตข้อมูลได้
cd starter
npm install
cp .env.example .env                             # แก้ DB_PASSWORD / DATABASE_URL
npx prisma db pull && npx prisma generate
npm start           # พอร์ต 3000
node ../tests/test-runner.mjs                    # ตรวจคะแนน (เปิดอีก terminal)
node ../tests/make-token.mjs admin               # เฉพาะชุด 1: ออก JWT ไว้ลองใน Postman
```
- `starter/` = template ข้อสอบจริง (ชุด 1 เพิ่ม `jose`) (ต้องเติมเอง ดูตาราง ⚠️ "จุดที่ต้องแก้ใน template" ใน spec)
- `solution/` = เฉลยที่ผ่าน 110/110 + `README.md` สรุปจุดสำคัญ **ลองทำเองก่อนค่อยเปิด**
- เวลาจริงในห้องสอบ 120 นาที จับเวลาตามตาราง "แนะนำการแบ่งเวลา" ในแต่ละ spec

## ต่างจากข้อสอบจริงตรงไหน
ชุด 2-5 ใช้ module ตาม template (Express, MySQL2/MariaDB adapter, Prisma, Zod)

**เฉพาะชุด 1:** template จริง**ไม่มี** `jose` และ `auth.js` มาให้ ชุดนี้เพิ่ม `jose` ใน `package.json` และให้เขียน middleware เอง
ใช้ HS256 + `JWT_SECRET` เพื่อให้ test runner ออก token เองได้แบบ offline (วิธีเปลี่ยนเป็น Keycloak อยู่ในหัวข้อ 3 ของ spec ชุด 1)

`exam1-library/my-attempt/` = โค้ดที่เคยลองทำไว้บนโครงเก่า (เก็บไว้อ้างอิง)

`_shared/` คือไฟล์ต้นแบบที่ใช้สร้างทั้ง 5 ชุด (`bash _shared/build.sh <exam-dir> <spec> <db>`) ไม่ต้องใช้ตอนฝึก
