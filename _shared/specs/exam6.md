# 👥 ข้อสอบจำลอง Final 6: Team Tasks API
## ระดับความยาก: ⭐⭐ (ฝึก operator ของ Prisma) · เวลา 90 นาที · 110 คะแนน (คิดเต็ม 100)

### 👤 ข้อมูลผู้เข้าสอบ
* **Student ID:** `6812346789` · **ชื่อ:** `Practice Student` · **Secret Key:** `FX6-KEY`
* **ฐานข้อมูล:** `team_db` · **เนื้อหาที่วัด:** `some` `every` `none` `is` `isNot` `startsWith` `endsWith` `notIn` `not` `connect` `upsert` `createMany` `deleteMany` `aggregate` `groupBy`

<!-- COMMON-NOAUTH -->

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
