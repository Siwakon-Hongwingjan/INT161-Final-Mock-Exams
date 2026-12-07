// Usage: node tests/test-runner.mjs [studentId] [port]
import { get, post, put, del, token, test, start, summary, status, eq, keys, assert,
  errorEnvelope, validationError } from "./harness.mjs";

await start("MOCK FINAL 1 : Library API (Beginner)");
const ADMIN = token({ sub: "u-admin", username: "admin", roles: ["admin"] });
const MEMBER = token({ sub: "u-alice", username: "alice", roles: ["member"] });
const SUMMARY = ["id", "isbn", "title", "price", "author"];
const DETAIL = ["id", "isbn", "title", "price", "publishedYear", "stock", "author"];
const ISBN = "9786160000011";

// เก็บกวาดหนังสือที่ค้างจากรอบก่อน
for (const b of (await get(`/books?q=Mock%20Exam&limit=50`)).data ?? []) await del(`/books/${b.id}`, { auth: ADMIN });

// ---------------- 0. Identity ----------------
await test("0. Identity", "GET /student-info?ip&time", 10, async () => {
  const time = new Date().toISOString();
  const r = await get(`/student-info?ip=127.0.0.1&time=${encodeURIComponent(time)}`);
  status(r, 200);
  eq(r.data, { studentId: "6812346789", name: "Practice Student", secretKey: "FX1-KEY", ip: "127.0.0.1", time }, "data");
});

// ---------------- 1. GET /books ----------------
await test("1. GET /books", "pagination envelope", 10, async () => {
  const r = await get("/books?page=1&limit=5");
  status(r, 200);
  eq(r.data.length, 5, "items");
  eq(r.json.pagination, { total: 24, page: 1, size: 5, totalPages: 5, hasNextPage: true, hasPrevPage: false }, "page 1");
  const last = await get("/books?page=5&limit=5");
  eq(last.data.map((b) => b.id), [21, 22, 23, 24], "page 5 ids (ORDER BY id)");
  eq(last.json.pagination, { total: 24, page: 5, size: 5, totalPages: 5, hasNextPage: false, hasPrevPage: true }, "page 5");
  const def = await get("/books");
  eq([def.data.length, def.json.pagination.page, def.json.pagination.size], [10, 1, 10], "defaults page=1 limit=10");
});
await test("1. GET /books", "Summary DTO (price is number)", 5, async () => {
  const r = await get("/books?page=1&limit=2");
  keys(r.data[0], SUMMARY, "summary DTO");
  eq(r.data[0], { id: 1, isbn: "9780099448822", title: "Norwegian Wood", price: 395, author: "Haruki Murakami" }, "first book");
});
await test("1. GET /books", "filter authorId / q (contains)", 5, async () => {
  const a = await get("/books?authorId=3&limit=50");
  eq([a.data.map((b) => b.id), a.json.pagination.total], [[9, 10, 11, 12, 13], 5], "authorId=3");
  const q = await get("/books?q=murder&limit=50");
  eq(q.data.map((b) => b.id), [10, 12, 13], "q=murder");
  const both = await get("/books?authorId=1&q=the&limit=50");
  eq(both.data.map((b) => b.id), [2, 4, 24], "authorId=1&q=the");
});
await test("1. GET /books", "invalid query -> 400 VALIDATION_FAILED", 5, async () => {
  validationError(await get("/books?page=0"), "query.page");
  validationError(await get("/books?limit=51"), "query.limit");
  validationError(await get("/books?authorId=abc"), "query.authorId");
});

// ---------------- 2. GET /books/:id ----------------
await test("2. GET /books/:id", "Detail DTO with author", 10, async () => {
  const r = await get("/books/6");
  status(r, 200);
  keys(r.data, DETAIL, "detail DTO");
  eq(r.data, { id: 6, isbn: "9780451524935", title: "1984", price: 299, publishedYear: 1949, stock: 20,
    author: { id: 2, name: "George Orwell", nationality: "British" } }, "book 6");
});
await test("2. GET /books/:id", "404 not found / 400 bad id", 5, async () => {
  const nf = await get("/books/99999");
  status(nf, 404);
  errorEnvelope(nf, "NOT_FOUND");
  validationError(await get("/books/abc"), "params.id");
});

// ---------------- 3. POST /books ----------------
const body = { isbn: ISBN, title: "  Mock Exam Handbook  ", authorId: 6, price: 199.5, publishedYear: 2026, stock: 10 };
let createdId = null;
await test("3. POST /books", "401 without/invalid token", 5, async () => {
  const none = await post("/books", body);
  status(none, 401, "no token:");
  errorEnvelope(none, "UNAUTHORIZED");
  status(await post("/books", body, { auth: "Basic abc" }), 401, "Basic scheme:");
  status(await post("/books", body, { auth: token({ secret: "wrong-secret-wrong-secret-123456" }) }), 401, "bad signature:");
  status(await post("/books", body, { auth: token({ expiresIn: -60 }) }), 401, "expired:");
  status(await post("/books", body, { auth: token({ audience: "other-api" }) }), 401, "wrong audience:");
});
await test("3. POST /books", "201 Created + Detail DTO (title trimmed)", 10, async () => {
  const r = await post("/books", body, { auth: MEMBER });
  status(r, 201);
  createdId = r.data?.id;
  keys(r.data, DETAIL, "created DTO");
  assert(createdId >= 100, `new id should come from AUTO_INCREMENT (>=100), got ${createdId}`);
  eq({ ...r.data, id: 0 }, { id: 0, isbn: ISBN, title: "Mock Exam Handbook", price: 199.5, publishedYear: 2026, stock: 10,
    author: { id: 6, name: "Chart Korbjitti", nationality: "Thai" } }, "created book");
  eq((await get(`/books/${createdId}`)).data?.title, "Mock Exam Handbook", "GET after create");
});
await test("3. POST /books", "400 validation (strict body)", 5, async () => {
  validationError(await post("/books", { ...body, isbn: "12345" }, { auth: MEMBER }), "body.isbn");
  validationError(await post("/books", { ...body, price: -1 }, { auth: MEMBER }), "body.price");
  validationError(await post("/books", { ...body, publishedYear: 2999 }, { auth: MEMBER }), "body.publishedYear");
  validationError(await post("/books", { ...body, title: "   " }, { auth: MEMBER }), "body.title");
  validationError(await post("/books", { ...body, isbn: "9786160000099", isAdmin: true }, { auth: MEMBER }));
});
await test("3. POST /books", "404 unknown author / 409 duplicate isbn", 5, async () => {
  const nf = await post("/books", { ...body, isbn: "9786160000098", authorId: 999 }, { auth: MEMBER });
  status(nf, 404, "authorId 999:");
  errorEnvelope(nf, "NOT_FOUND");
  const dup = await post("/books", { ...body, isbn: "9780451524935" }, { auth: MEMBER });
  status(dup, 409, "duplicate isbn:");
  errorEnvelope(dup);
});

// ---------------- 4. PUT /books/:id ----------------
await test("4. PUT /books/:id", "200 partial update", 10, async () => {
  assert(createdId, "skipped: POST did not create a book");
  const r = await put(`/books/${createdId}`, { price: 250, stock: 3 }, { auth: MEMBER });
  status(r, 200);
  keys(r.data, DETAIL, "updated DTO");
  eq([r.data.title, r.data.price, r.data.stock], ["Mock Exam Handbook", 250, 3], "updated values");
});
await test("4. PUT /books/:id", "404 / 401 / 400 empty body", 5, async () => {
  const nf = await put("/books/99999", { price: 1 }, { auth: MEMBER });
  status(nf, 404);
  errorEnvelope(nf, "NOT_FOUND");
  status(await put("/books/1", { price: 1 }), 401, "no token:");
  validationError(await put("/books/1", {}, { auth: MEMBER }));
});

// ---------------- 5. DELETE /books/:id ----------------
await test("5. DELETE /books/:id", "401 without token", 5, async () => {
  const r = await del(`/books/${createdId ?? 1}`);
  status(r, 401);
  errorEnvelope(r, "UNAUTHORIZED");
});
await test("5. DELETE /books/:id", "403 for non-admin", 5, async () => {
  const r = await del(`/books/${createdId ?? 1}`, { auth: MEMBER });
  status(r, 403);
  errorEnvelope(r, "FORBIDDEN");
});
await test("5. DELETE /books/:id", "204 for admin and really deleted", 5, async () => {
  assert(createdId, "skipped: POST did not create a book");
  const r = await del(`/books/${createdId}`, { auth: ADMIN });
  status(r, 204);
  eq(r.text, "", "204 body");
  status(await get(`/books/${createdId}`), 404, "GET after delete:");
});
await test("5. DELETE /books/:id", "404 for unknown id", 5, async () => {
  const r = await del("/books/99999", { auth: ADMIN });
  status(r, 404);
  errorEnvelope(r, "NOT_FOUND");
});

summary();
