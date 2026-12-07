// Usage: node tests/test-runner.mjs [studentId] [port]
import { get, post, del, test, start, summary, status, eq, keys, assert,
  errorEnvelope, validationError } from "./harness.mjs";

await start("MOCK FINAL 4 : Online Course API (Intermediate+)");
const SUMMARY = ["id", "code", "title", "level", "price", "instructor", "seatsLeft"];
const DETAIL = ["id", "code", "title", "description", "level", "price", "capacity", "enrolled", "seatsLeft", "instructor"];
const ids = (r) => (r.data ?? []).map((x) => x.id ?? x.enrollmentId);

const person = (n) => ({ studentName: n, studentEmail: `${n.toLowerCase()}@int161.dev` });
const ERIN = person("Erin"), FRANK = person("Frank");
const ALICE = "alice@int161.dev", BOB = "bob@int161.dev";
// เก็บกวาด: ถอนการสมัครของ erin/frank ที่ค้างจากรอบก่อน
for (const p of [ERIN, FRANK])
  for (const e of (await get(`/enrollments?studentEmail=${p.studentEmail}&take=20`)).data ?? [])
    await del(`/enrollments/${e.enrollmentId}`);

await test("0. Identity", "GET /student-info?ip&time", 10, async () => {
  const time = new Date().toISOString();
  const r = await get(`/student-info?ip=172.16.0.4&time=${encodeURIComponent(time)}`);
  status(r, 200);
  eq(r.data, { studentId: "6812346789", name: "Practice Student", secretKey: "FX4-KEY", ip: "172.16.0.4", time }, "data");
});

// ---------------- 1. GET /courses ----------------
await test("1. GET /courses", "PUBLISHED only + pagination + DTO + seatsLeft", 7, async () => {
  const r = await get("/courses?sort=title&limit=30");
  status(r, 200);
  eq(r.json.pagination, { total: 12, page: 1, size: 30, totalPages: 1, hasNextPage: false, hasPrevPage: false }, "pagination");
  keys(r.data[0], SUMMARY, "summary DTO");
  eq(r.data.find((c) => c.id === 5), { id: 5, code: "BKE201", title: "Prisma ORM Deep Dive", level: "INTERMEDIATE", price: 1990,
    instructor: "Ploy Srisuk", seatsLeft: 0 }, "course 5");
  eq(r.data.find((c) => c.id === 1)?.seatsLeft, 49, "course 1 seatsLeft");
  const d = await get("/courses");
  eq([ids(d), d.json.pagination.size, d.json.pagination.totalPages], [[12, 11, 10, 9, 8, 7], 6, 2], "default: newest, limit 6");
});
await test("1. GET /courses", "q searches title OR description OR code", 5, async () => {
  eq(ids(await get("/courses?q=api&sort=price_asc")), [4, 6], "q=api");
  eq(ids(await get("/courses?q=web&sort=price_asc")), [1, 2, 11, 3], "q=web");
  eq(ids(await get("/courses?q=dat1&sort=price_asc")), [7], "q=dat1 (code)");
});
await test("1. GET /courses", "level / free / instructorId", 5, async () => {
  eq(ids(await get("/courses?level=ADVANCED&sort=price_asc")), [6, 9, 12], "ADVANCED");
  eq(ids(await get("/courses?level=BEGINNER,INTERMEDIATE&free=true&sort=price_asc")), [1, 7, 10], "free beginner/intermediate");
  eq(ids(await get("/courses?level=BEGINNER&free=false&sort=price_asc")), [2, 4], "paid beginner");
  eq(ids(await get("/courses?instructorId=2&sort=price_asc")), [4, 5, 6], "instructor 2");
});
await test("1. GET /courses", "sort", 5, async () => {
  eq(ids(await get("/courses?sort=price_desc&limit=3")), [12, 9, 6], "price_desc");
  eq(ids(await get("/courses?sort=price_asc&limit=4")), [1, 7, 10, 2], "price_asc tie by id");
  eq(ids(await get("/courses?sort=title&limit=3")), [6, 8, 11], "title");
  eq(ids(await get("/courses?sort=newest&page=2")), [6, 5, 4, 3, 2, 1], "newest page 2");
});
await test("1. GET /courses", "400", 3, async () => {
  validationError(await get("/courses?sort=cheap"), "query.sort");
  validationError(await get("/courses?free=1"), "query.free");
  validationError(await get("/courses?level=EXPERT"), "query.level");
  validationError(await get("/courses?limit=31"), "query.limit");
});

// ---------------- 2. GET /courses/:id ----------------
await test("2. GET /courses/:id", "Detail DTO", 7, async () => {
  const r = await get("/courses/5");
  status(r, 200);
  keys(r.data, DETAIL, "detail DTO");
  eq(r.data, { id: 5, code: "BKE201", title: "Prisma ORM Deep Dive", description: "Data modeling, relations, filtering and pagination with Prisma.",
    level: "INTERMEDIATE", price: 1990, capacity: 3, enrolled: 3, seatsLeft: 0,
    instructor: { id: 2, name: "Ploy Srisuk", email: "ploy@int161.dev" } }, "course 5");
});
await test("2. GET /courses/:id", "404 for unknown / DRAFT / ARCHIVED", 3, async () => {
  for (const id of [999, 13, 15]) {
    const r = await get(`/courses/${id}`);
    status(r, 404, `course ${id}:`);
    errorEnvelope(r, "NOT_FOUND");
  }
});

// ---------------- 3. POST /courses/:id/enrollments ----------------
let erinEnrollment = null;
await test("3. Enroll", "201 Created (email lowercased)", 10, async () => {
  const r = await post("/courses/12/enrollments", { studentName: " Erin ", studentEmail: " ERIN@int161.dev " });
  status(r, 201);
  erinEnrollment = r.data;
  keys(r.data, ["enrollmentId", "courseId", "courseCode", "studentName", "studentEmail", "enrolledAt"], "enrollment DTO");
  eq([r.data.courseId, r.data.courseCode, r.data.studentName, r.data.studentEmail], [12, "DEV301", "Erin", "erin@int161.dev"], "values");
  assert(r.data.enrollmentId >= 100, `enrollmentId should be >= 100, got ${r.data.enrollmentId}`);
  assert(!Number.isNaN(Date.parse(r.data.enrolledAt)), `enrolledAt must be an ISO date, got ${r.data.enrolledAt}`);
  eq((await get("/courses/12")).data?.seatsLeft, 0, "course 12 seatsLeft after enroll");
});
await test("3. Enroll", "400 validation", 5, async () => {
  validationError(await post("/courses/12/enrollments", { ...FRANK, studentEmail: "frank" }), "body.studentEmail");
  validationError(await post("/courses/12/enrollments", { ...FRANK, studentName: " " }), "body.studentName");
  validationError(await post("/courses/12/enrollments", { ...FRANK, courseId: 1 }));
  validationError(await post("/courses/abc/enrollments", FRANK), "params.id");
});
await test("3. Enroll", "404 unknown / draft course", 3, async () => {
  const nf = await post("/courses/999/enrollments", FRANK);
  status(nf, 404, "999:");
  errorEnvelope(nf, "NOT_FOUND");
  status(await post("/courses/13/enrollments", FRANK), 404, "draft:");
});
await test("3. Enroll", "409 COURSE_FULL", 4, async () => {
  const full = await post("/courses/5/enrollments", FRANK);
  status(full, 409, "course 5:");
  errorEnvelope(full, "COURSE_FULL");
  const full12 = await post("/courses/12/enrollments", FRANK);
  status(full12, 409, "course 12 after erin:");
  errorEnvelope(full12, "COURSE_FULL");
});
await test("3. Enroll", "409 ALREADY_ENROLLED", 3, async () => {
  const again = await post("/courses/1/enrollments", { studentName: "alice", studentEmail: ALICE });
  status(again, 409);
  errorEnvelope(again, "ALREADY_ENROLLED");
});

// ---------------- 4. GET /enrollments (cursor) ----------------
const mine = (email, extra = "") => get(`/enrollments?studentEmail=${email}${extra}`);
await test("4. GET /enrollments", "cursor pagination", 10, async () => {
  const p1 = await mine(ALICE, "&take=2");
  status(p1, 200);
  keys(p1.data[0], ["enrollmentId", "courseId", "code", "title", "enrolledAt"], "item DTO");
  eq([ids(p1), p1.json.nextCursor], [[4, 5], 5], "page 1");
  eq([p1.data[0].code, p1.data[0].title], ["WEB101", "HTML & CSS Basics"], "first item");
  const p2 = await mine(ALICE, "&take=2&cursor=5");
  eq([ids(p2), p2.json.nextCursor], [[6, 9], 9], "page 2");
  const p3 = await mine(ALICE, "&take=2&cursor=9");
  eq([ids(p3), p3.json.nextCursor], [[11], null], "page 3");
  const all = await mine(ALICE);
  eq([ids(all), all.json.nextCursor], [[4, 5, 6, 9, 11], null], "default take 5 (exactly 5 -> no next)");
});
await test("4. GET /enrollments", "filter by email + 400", 5, async () => {
  eq(ids(await mine(BOB)), [1, 7, 10], "bob");
  validationError(await get("/enrollments"), "query.studentEmail");
  validationError(await mine(ALICE, "&take=21"), "query.take");
  validationError(await mine(ALICE, "&cursor=x"), "query.cursor");
});

// ---------------- 5. DELETE /enrollments/:id ----------------
await test("5. DELETE /enrollments/:id", "204 and seat returned", 5, async () => {
  assert(erinEnrollment, "skipped: enroll failed");
  status(await del(`/enrollments/${erinEnrollment.enrollmentId}`), 204);
  eq((await get("/courses/12")).data?.seatsLeft, 1, "course 12 seatsLeft after delete");
});
await test("5. DELETE /enrollments/:id", "404 / 400", 5, async () => {
  const r = await del("/enrollments/99999");
  status(r, 404);
  errorEnvelope(r, "NOT_FOUND");
  validationError(await del("/enrollments/abc"), "params.id");
});

// ---------------- 6. POST /courses ----------------
const L = String.fromCharCode(65 + (Date.now() % 26));
const code = `Z${L}${String.fromCharCode(65 + Math.floor(Date.now() / 26) % 26)}${String(Date.now()).slice(-3)}`;
const course = { code: `  ${code.toLowerCase()} `, title: "Mock Exam Testing", level: "BEGINNER", price: 0, capacity: 10, instructorId: 4 };
await test("6. POST /courses", "201 DRAFT (code uppercased)", 7, async () => {
  const r = await post("/courses", course);
  status(r, 201);
  keys(r.data, [...DETAIL, "status"], "created DTO");
  eq({ ...r.data, id: 0 }, { id: 0, code, title: "Mock Exam Testing", description: null, level: "BEGINNER", price: 0, capacity: 10,
    enrolled: 0, seatsLeft: 10, status: "DRAFT", instructor: { id: 4, name: "Kanya Lee", email: "kanya@int161.dev" } }, "created course");
  status(await get(`/courses/${r.data.id}`), 404, "draft hidden from public:");
});
await test("6. POST /courses", "404 / 409 / 400", 8, async () => {
  const nf = await post("/courses", { ...course, code: "ZZZ998", instructorId: 99 });
  status(nf, 404, "instructor 99:");
  errorEnvelope(nf, "NOT_FOUND");
  const dup = await post("/courses", { ...course, code: "web101" });
  status(dup, 409, "duplicate code:");
  errorEnvelope(dup);
  validationError(await post("/courses", { ...course, code: "TS101" }), "body.code");
  validationError(await post("/courses", { ...course, capacity: 0 }), "body.capacity");
  validationError(await post("/courses", { ...course, level: "EASY" }), "body.level");
  validationError(await post("/courses", { ...course, status: "PUBLISHED" }));
});

summary();
