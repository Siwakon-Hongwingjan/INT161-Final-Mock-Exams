# 🛒 ข้อสอบจำลอง Final 5: Shop Orders API
## ระดับความยาก: ⭐⭐⭐⭐⭐ Advanced (จำลองข้อสอบจริงแบบเต็ม) · เวลา 120 นาที · 110 คะแนน (คิดเต็ม 100)

### 👤 ข้อมูลผู้เข้าสอบ
* **Student ID:** `6812346789` · **ชื่อ:** `Practice Student` · **Secret Key:** `FX5-KEY`
* **ฐานข้อมูล:** `shop_db` · **เนื้อหาที่วัด:** ทุกอย่างรวมกัน + **`$transaction`** (ตัด stock แบบ all-or-nothing), nested create, array validation, state transition, relation 3 ชั้น, exception handler, `_count`, filter ช่วงวันที่

### ⏱️ แนะนำการแบ่งเวลา
| เวลา | งาน |
|---|---|
| 00:00-00:15 | import DB, `.env`, `db pull`, `/student-info` |
| 00:15-00:35 | ข้อ 1 products |
| 00:35-01:15 | ข้อ 2 POST orders (ข้อใหญ่สุด) |
| 01:15-01:30 | ข้อ 3 order detail, ข้อ 4 order list |
| 01:30-01:50 | ข้อ 5 status transition |
| 01:50-02:00 | ข้อ 6 POST/DELETE products |

<!-- COMMON-NOAUTH -->

---

## 🗄️ 4. ฐานข้อมูล `shop_db`
`categories` 1 : N `products` 1 : N `order_items` N : 1 `orders`

| ตาราง `products` | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | INT PK AI | 20 สินค้า, **id 8 `is_active = false`** (ลูกค้าไม่เห็น/สั่งไม่ได้) |
| `sku` | VARCHAR(20) | UNIQUE เช่น `LAP-001` |
| `name` | VARCHAR(150) | |
| `category_id` | INT | FK → categories (1 Laptops, 2 Phones, 3 Accessories, 4 Audio) |
| `price` | DECIMAL(10,2) | |
| `stock` | INT | |
| `is_active` | BOOLEAN | |

| ตาราง `orders` | ชนิด | หมายเหตุ |
|---|---|---|
| `id` | INT PK AI | 8 orders (id 1-8) สร้างระหว่าง 2026-10-01 ถึง 2026-10-20 |
| `customer_email`, `customer_name` | VARCHAR | รับจาก body ตอนสั่ง เช่น `alice@int161.dev` |
| `status` | ENUM('PENDING','PAID','SHIPPED','CANCELLED') | DEFAULT `PENDING` |
| `total` | DECIMAL(12,2) | ผลรวม `quantity × unit_price` |
| `created_at` | TIMESTAMP | |

| ตาราง `order_items` | `id`, `order_id` (FK CASCADE), `product_id` (FK **RESTRICT**), `quantity`, `unit_price` (ราคา ณ ตอนสั่ง), UNIQUE(`order_id`,`product_id`) |
|---|---|

---

## 📋 5. Endpoints
**Order DTO** (ข้อ 2, 3, 5) เรียง items ตาม id
```json
{ "id": 1, "customerName": "alice", "status": "PAID", "total": 54190, "createdAt": "2026-10-01T10:00:00.000Z",
  "items": [
    { "productId": 1, "sku": "LAP-001", "name": "ThinkPad X1 Carbon", "quantity": 1, "unitPrice": 52900, "subtotal": 52900 },
    { "productId": 9, "sku": "ACC-001", "name": "USB-C Hub 7-in-1", "quantity": 1, "unitPrice": 1290, "subtotal": 1290 } ] }
```

### 0) [GET] `/student-info` — 10 คะแนน
คืน `{ studentId, name, secretKey: "FX5-KEY", ip, time }` จาก query `ip`, `time`

### 1) [GET] `/products` — 20 คะแนน (เฉพาะ `is_active = true`)
| Query | กติกา |
|---|---|
| `page`, `limit` | default 1 / 10, limit ≤ 50 |
| `q` | 1-50 ตัว ค้นใน `name` หรือ `sku` |
| `categoryId` | int ≥ 1 |
| `minPrice`, `maxPrice` | number ≥ 0, ถ้าส่งทั้งคู่ min ≤ max (ไม่งั้น 400 field `query.minPrice`) |
| `inStock` | `true` → stock > 0 · `false` → stock = 0 |
| `sort` | `id` (default) · `price` · `-price` · `name` · `-name` (`-` = มากไปน้อย) ค่าเท่ากันเรียง `id` asc |

DTO: `{ "id": 1, "sku": "LAP-001", "name": "ThinkPad X1 Carbon", "price": 52900, "stock": 5, "category": "Laptops" }`

### 2) [POST] `/orders` — 30 คะแนน
```json
{ "customerName": "erin", "customerEmail": "erin@int161.dev",
  "items": [ { "productId": 7, "quantity": 1 }, { "productId": 11, "quantity": 2 } ] }
```
* `customerName` trim 1-100, `customerEmail` trim + ตัวเล็ก แล้วต้องเป็นอีเมล
* `items` 1-10 รายการ, `productId` int ≥ 1, `quantity` int 1-20, **ห้าม productId ซ้ำ** (400 field `body.items`), ทุก object เป็น `strictObject`
* สินค้าไม่มีหรือ `is_active = false` → 404 `NOT_FOUND`
* stock ไม่พอ → **409** `INSUFFICIENT_STOCK`
* ต้องทำใน **`prisma.$transaction`**: ตัด stock ทุกรายการ + สร้าง order และ items ถ้ารายการไหนพัง **ต้องไม่มีอะไรถูกบันทึกเลย** (stock ของรายการอื่นต้องไม่ถูกตัด)
* `unitPrice` = ราคาปัจจุบัน, `total` = ผลรวม subtotal · สำเร็จ → 201 + Order DTO (`status: "PENDING"`)
> 💡 ตัด stock แบบกันแย่งกัน: `tx.products.updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } })` ถ้า `count === 0` แปลว่า stock ไม่พอ

### 3) [GET] `/orders/:id` — 10 คะแนน
* คืน Order DTO · ไม่พบ → 404 · id ผิดรูปแบบ → 400

### 4) [GET] `/orders` — 15 คะแนน
| Query | กติกา |
|---|---|
| `page`, `limit` | default 1 / 10, ≤ 50 |
| `status` | comma list ของ 4 สถานะ |
| `customerEmail` | ตรงกับ `customer_email` |
| `from`, `to` | ISO date (`YYYY-MM-DD`) นับรวมทั้งวัน: `createdAt >= from 00:00` และ `< (to + 1 วัน) 00:00` (UTC) |

เรียง `createdAt` desc แล้ว `id` desc · DTO: `{ "id": 8, "customerName": "dan", "status": "PENDING", "total": 29900, "itemCount": 1, "createdAt": "2026-10-20T14:00:00.000Z" }`

### 5) [PATCH] `/orders/:id/status` — 15 คะแนน
Body: `{ "status": "PAID" | "SHIPPED" | "CANCELLED" }`
| จาก \ ไป | PAID | SHIPPED | CANCELLED |
|---|---|---|---|
| PENDING | ✅ | ❌ | ✅ |
| PAID | ❌ | ✅ | ✅ |
| SHIPPED / CANCELLED | ❌ | ❌ | ❌ |

* ไม่อนุญาต → **409** `INVALID_STATUS_TRANSITION`
* เปลี่ยนเป็น `CANCELLED` ต้อง **คืน stock** ทุกรายการ (ใน transaction เดียวกัน)
* สำเร็จ → 200 + Order DTO · ไม่พบ → 404 · `status` ผิด → 400

### 6) จัดการ products — 10 คะแนน
* **[POST] `/products`** body `strictObject`: `sku` (trim + uppercase, `^[A-Z0-9-]{4,20}$`), `name` 1-150, `categoryId` (ไม่มี → 404), `price` 0-9999999, `stock` int ≥ 0 → 201 + product DTO ข้อ 1 · sku ซ้ำ → 409
* **[DELETE] `/products/:id`** → 204 · มี order อ้างอยู่ → 409 · ไม่พบ → 404

---

## 📊 6. เกณฑ์คะแนน
| ข้อ | รายการ | คะแนน |
|---|---|---|
| 0 | Identity | 10 |
| 1 | pagination + DTO 6, filter 6, sort 4, 400 4 | 20 |
| 2 | 201 + total + ตัด stock 12, 400 8, 404/409 5, rollback 5 | 30 |
| 3 | order + items 7, 404/400 3 | 10 |
| 4 | filters 9, pagination + DTO 6 | 15 |
| 5 | transitions 7, cancel คืน stock 4, 404/400 4 | 15 |
| 6 | POST 201/409/404 5, DELETE 204/409/404 5 | 10 |
| | **รวม** | **110** |
