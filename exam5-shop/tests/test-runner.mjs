// Usage: node tests/test-runner.mjs [studentId] [port]
import { get, post, patch, del, test, start, summary, status, eq, keys, assert,
  errorEnvelope, validationError } from "./harness.mjs";

await start("MOCK FINAL 5 : Shop Orders API (Advanced)");
const PRODUCT = ["id", "sku", "name", "price", "stock", "category"];
const ORDER = ["id", "customerName", "status", "total", "createdAt", "items"];
const ITEM = ["productId", "sku", "name", "quantity", "unitPrice", "subtotal"];
const ids = (r) => (r.data ?? []).map((x) => x.id);
const stockOf = async (sku) => (await get(`/products?q=${sku}`)).data?.find((p) => p.sku === sku)?.stock;
const erin = { customerName: "erin", customerEmail: "erin@int161.dev" };
const order = (items) => post("/orders", { ...erin, items });
const erinOrders = async () => (await get("/orders?customerEmail=erin@int161.dev&limit=50")).json?.pagination?.total;

// เก็บกวาดจากรอบก่อน: ยกเลิก order ของ erin ที่ยังไม่จบ (คืน stock) และลบสินค้า MOCK
for (const o of (await get("/orders?customerEmail=erin@int161.dev&status=PENDING,PAID&limit=50")).data ?? [])
  await patch(`/orders/${o.id}/status`, { status: "CANCELLED" });
for (const p of (await get("/products?q=MOCK-&limit=50")).data ?? []) await del(`/products/${p.id}`);

await test("0. Identity", "GET /student-info?ip&time", 10, async () => {
  const time = new Date().toISOString();
  const r = await get(`/student-info?ip=127.0.0.1&time=${encodeURIComponent(time)}`);
  status(r, 200);
  eq(r.data, { studentId: "6812346789", name: "Practice Student", secretKey: "FX5-KEY", ip: "127.0.0.1", time }, "data");
});

// ---------------- 1. GET /products ----------------
await test("1. GET /products", "active only + pagination + DTO", 6, async () => {
  const r = await get("/products");
  status(r, 200);
  eq(ids(r), [1, 2, 3, 4, 5, 6, 7, 9, 10, 11], "page 1 (id 8 inactive hidden)");
  eq(r.json.pagination, { total: 19, page: 1, size: 10, totalPages: 2, hasNextPage: true, hasPrevPage: false }, "pagination");
  keys(r.data[0], PRODUCT, "product DTO");
  eq(r.data[0], { id: 1, sku: "LAP-001", name: "ThinkPad X1 Carbon", price: 52900, stock: 5, category: "Laptops" }, "product 1");
});
await test("1. GET /products", "q / categoryId / price / inStock", 6, async () => {
  eq(ids(await get("/products?q=book")), [2, 3, 18], "q=book (name)");
  eq(ids(await get("/products?q=acc-")), [9, 10, 11, 12, 13, 20], "q=acc- (sku)");
  eq(ids(await get("/products?categoryId=3&inStock=true")), [9, 10, 11, 12, 20], "accessories in stock");
  eq(ids(await get("/products?inStock=false")), [3, 13], "out of stock");
  eq(ids(await get("/products?minPrice=30000&maxPrice=50000")), [2, 3, 4, 5, 19], "30000-50000");
});
await test("1. GET /products", "sort", 4, async () => {
  eq(ids(await get("/products?minPrice=30000&maxPrice=50000&sort=price")), [3, 5, 2, 19, 4], "price asc, tie id");
  eq(ids(await get("/products?categoryId=4&sort=-price")), [15, 14, 16, 17], "audio -price");
  eq(ids(await get("/products?sort=name&limit=4")), [14, 3, 4, 6], "name");
  eq(ids(await get("/products?sort=-name&limit=3")), [11, 17, 9], "-name");
});
await test("1. GET /products", "400", 4, async () => {
  validationError(await get("/products?minPrice=500&maxPrice=100"), "query.minPrice");
  validationError(await get("/products?sort=price_desc"), "query.sort");
  validationError(await get("/products?inStock=yes"), "query.inStock");
  validationError(await get("/products?limit=51"), "query.limit");
});

// ---------------- 2. POST /orders ----------------
let orderA = null;
let pixelBefore, mouseBefore;
await test("2. POST /orders", "201 + total + stock decremented", 12, async () => {
  [pixelBefore, mouseBefore] = [await stockOf("PHN-003"), await stockOf("ACC-003")];
  const r = await order([{ productId: 7, quantity: 1 }, { productId: 11, quantity: 2 }]);
  status(r, 201);
  orderA = r.data;
  keys(r.data, ORDER, "order DTO");
  keys(r.data.items?.[0], ITEM, "item DTO");
  eq([r.data.customerName, r.data.status, r.data.total], ["erin", "PENDING", 29280], "order");
  eq(r.data.items, [
    { productId: 7, sku: "PHN-003", name: "Pixel 9", quantity: 1, unitPrice: 27900, subtotal: 27900 },
    { productId: 11, sku: "ACC-003", name: "Wireless Mouse", quantity: 2, unitPrice: 690, subtotal: 1380 },
  ], "items");
  assert(!Number.isNaN(Date.parse(r.data.createdAt)), "createdAt must be ISO date");
  eq([await stockOf("PHN-003"), await stockOf("ACC-003")], [pixelBefore - 1, mouseBefore - 2], "stock after order");
});
await test("2. POST /orders", "400 validation", 8, async () => {
  validationError(await order([]), "body.items");
  validationError(await post("/orders", erin), "body.items");
  validationError(await post("/orders", { ...erin, customerEmail: "erin", items: [{ productId: 11, quantity: 1 }] }), "body.customerEmail");
  validationError(await post("/orders", { ...erin, customerName: "", items: [{ productId: 11, quantity: 1 }] }), "body.customerName");
  validationError(await order([{ productId: 11, quantity: 0 }]), "body.items");
  validationError(await order([{ productId: 11, quantity: 1 }, { productId: 11, quantity: 2 }]), "body.items");
  validationError(await order([{ productId: 11, quantity: 1, price: 1 }]), "body.items");
  validationError(await order(Array.from({ length: 11 }, (_, i) => ({ productId: i + 1, quantity: 1 }))), "body.items");
});
await test("2. POST /orders", "404 product / 409 INSUFFICIENT_STOCK", 5, async () => {
  const nf = await order([{ productId: 999, quantity: 1 }]);
  status(nf, 404, "product 999:");
  errorEnvelope(nf, "NOT_FOUND");
  status(await order([{ productId: 8, quantity: 1 }]), 404, "inactive product 8:");
  const zero = await order([{ productId: 3, quantity: 1 }]);
  status(zero, 409, "stock 0:");
  errorEnvelope(zero, "INSUFFICIENT_STOCK");
  status(await order([{ productId: 19, quantity: 2 }]), 409, "stock 1 qty 2:");
});
await test("2. POST /orders", "transaction rollback (nothing saved)", 5, async () => {
  const [mouse, orders] = [await stockOf("ACC-003"), await erinOrders()];
  const r = await order([{ productId: 11, quantity: 1 }, { productId: 19, quantity: 2 }]);
  status(r, 409);
  errorEnvelope(r, "INSUFFICIENT_STOCK");
  eq(await stockOf("ACC-003"), mouse, "mouse stock must be unchanged");
  eq(await erinOrders(), orders, "no new order for erin");
});

// ---------------- 3. GET /orders/:id ----------------
await test("3. GET /orders/:id", "order + items + product", 7, async () => {
  const one = await get("/orders/1");
  status(one, 200);
  eq(one.data, { id: 1, customerName: "alice", status: "PAID", total: 54190, createdAt: "2026-10-01T10:00:00.000Z", items: [
    { productId: 1, sku: "LAP-001", name: "ThinkPad X1 Carbon", quantity: 1, unitPrice: 52900, subtotal: 52900 },
    { productId: 9, sku: "ACC-001", name: "USB-C Hub 7-in-1", quantity: 1, unitPrice: 1290, subtotal: 1290 }] }, "order 1");
});
await test("3. GET /orders/:id", "404 / 400", 3, async () => {
  const nf = await get("/orders/99999");
  status(nf, 404);
  errorEnvelope(nf, "NOT_FOUND");
  validationError(await get("/orders/abc"), "params.id");
});

// ---------------- 4. GET /orders ----------------
await test("4. GET /orders", "filters status / customerEmail / from-to", 9, async () => {
  const all = await get("/orders?to=2026-10-31");
  eq([ids(all), all.json.pagination?.total], [[8, 7, 6, 5, 4, 3, 2, 1], 8], "seed orders newest first");
  eq(ids(await get("/orders?status=PENDING&to=2026-10-31")), [8, 5, 3], "PENDING");
  eq(ids(await get("/orders?status=PAID,SHIPPED&to=2026-10-31")), [7, 6, 2, 1], "PAID,SHIPPED");
  eq(ids(await get("/orders?customerEmail=alice@int161.dev")), [7, 3, 1], "alice");
  eq(ids(await get("/orders?from=2026-10-05&to=2026-10-12")), [6, 5, 4, 3], "from-to inclusive");
  validationError(await get("/orders?status=DONE"), "query.status");
  validationError(await get("/orders?from=10/05/2026"), "query.from");
});
await test("4. GET /orders", "pagination + DTO with itemCount", 6, async () => {
  const r = await get("/orders?to=2026-10-31&limit=3&page=2");
  eq(ids(r), [5, 4, 3], "page 2");
  eq(r.json.pagination, { total: 8, page: 2, size: 3, totalPages: 3, hasNextPage: true, hasPrevPage: true }, "pagination");
  keys(r.data[0], ["id", "customerName", "status", "total", "itemCount", "createdAt"], "summary DTO");
  eq(r.data[0], { id: 5, customerName: "bob", status: "PENDING", total: 15390, itemCount: 2, createdAt: "2026-10-10T08:00:00.000Z" }, "order 5");
});

// ---------------- 5. PATCH /orders/:id/status ----------------
const setStatus = (id, s) => patch(`/orders/${id}/status`, { status: s });
await test("5. PATCH status", "allowed / not allowed transitions", 7, async () => {
  const b = await order([{ productId: 17, quantity: 1 }]);
  status(b, 201, "create order B:");
  const paid = await setStatus(b.data.id, "PAID");
  status(paid, 200, "PENDING->PAID:");
  keys(paid.data, ORDER, "order DTO");
  eq(paid.data.status, "PAID", "status");
  eq((await setStatus(b.data.id, "SHIPPED")).data?.status, "SHIPPED", "PAID->SHIPPED");
  const bad = await setStatus(b.data.id, "CANCELLED");
  status(bad, 409, "SHIPPED->CANCELLED:");
  errorEnvelope(bad, "INVALID_STATUS_TRANSITION");
  assert(orderA, "skipped: order A was not created");
  status(await setStatus(orderA.id, "SHIPPED"), 409, "PENDING->SHIPPED:");
});
await test("5. PATCH status", "CANCELLED restores stock", 4, async () => {
  assert(orderA, "skipped: order A was not created");
  const r = await setStatus(orderA.id, "CANCELLED");
  status(r, 200);
  eq(r.data?.status, "CANCELLED", "status");
  eq([await stockOf("PHN-003"), await stockOf("ACC-003")], [pixelBefore, mouseBefore], "stock restored");
  status(await setStatus(orderA.id, "PAID"), 409, "CANCELLED->PAID:");
});
await test("5. PATCH status", "404 / 400", 4, async () => {
  status(await setStatus(99999, "PAID"), 404, "unknown:");
  validationError(await setStatus(3, "PENDING"), "body.status");
});

// ---------------- 6. products ----------------
const sku = `mock-${String(Date.now()).slice(-6)}`;
let newProduct = null;
await test("6. products", "POST 201 / 409 / 404", 5, async () => {
  const body = { sku: ` ${sku} `, name: "Mock Exam Cable", categoryId: 3, price: 99, stock: 5 };
  const r = await post("/products", body);
  status(r, 201);
  newProduct = r.data;
  eq({ ...r.data, id: 0 }, { id: 0, sku: sku.toUpperCase(), name: "Mock Exam Cable", price: 99, stock: 5, category: "Accessories" }, "created product");
  status(await post("/products", { ...body, sku: "lap-001" }), 409, "duplicate sku:");
  status(await post("/products", { ...body, sku: "MOCK-X1", categoryId: 99 }), 404, "category 99:");
});
await test("6. products", "DELETE 204 / 409 in use / 404", 5, async () => {
  assert(newProduct, "skipped: POST failed");
  status(await del(`/products/${newProduct.id}`), 204, "delete new product:");
  const inUse = await del("/products/1");
  status(inUse, 409, "product 1 has orders:");
  errorEnvelope(inUse);
  status(await del("/products/99999"), 404, "unknown:");
});

summary();
