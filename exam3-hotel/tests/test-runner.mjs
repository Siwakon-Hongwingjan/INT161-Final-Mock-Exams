// Usage: node tests/test-runner.mjs [studentId] [port]
import { get, post, patch, test, start, summary, status, eq, keys, assert,
  errorEnvelope, validationError } from "./harness.mjs";

await start("MOCK FINAL 3 : Hotel Booking API (Intermediate)");
const ROOM = ["id", "roomNo", "type", "pricePerNight", "capacity", "isActive"];
const BOOKING = ["id", "roomId", "roomNo", "guestName", "checkIn", "checkOut", "nights", "guests", "totalPrice", "status"];
const ids = (r) => (r.data ?? []).map((x) => x.id);

// เก็บกวาด: ยกเลิกการจองของ dave ที่ค้างจากรอบก่อน
for (const b of (await get("/bookings?guestName=dave&status=CONFIRMED&limit=20")).data ?? [])
  await patch(`/bookings/${b.id}/cancel`);

await test("0. Identity", "GET /student-info?ip&time", 10, async () => {
  const time = new Date().toISOString();
  const r = await get(`/student-info?ip=192.168.1.20&time=${encodeURIComponent(time)}`);
  status(r, 200);
  eq(r.data, { studentId: "6812346789", name: "Practice Student", secretKey: "FX3-KEY", ip: "192.168.1.20", time }, "data");
});

// ---------------- 1. GET /rooms ----------------
await test("1. GET /rooms", "pagination + DTO (BigInt id as string)", 8, async () => {
  const r = await get("/rooms?limit=5&page=3");
  status(r, 200);
  eq(ids(r), ["11", "12"], "page 3 ids");
  eq(r.json.pagination, { total: 12, page: 3, size: 5, totalPages: 3, hasNextPage: false, hasPrevPage: true }, "pagination");
  keys(r.data[0], ROOM, "room DTO");
  eq((await get("/rooms")).data?.[3], { id: "4", roomNo: "104", type: "STANDARD", pricePerNight: 1350, capacity: 3, isActive: false }, "room 4");
});
await test("1. GET /rooms", "filters type / price / capacity / active", 8, async () => {
  eq(ids(await get("/rooms?type=SUITE")), ["9", "10", "11", "12"], "type=SUITE");
  eq(ids(await get("/rooms?type=DELUXE,SUITE&minCapacity=4&active=true")), ["7", "8", "9", "10", "11"], "deluxe/suite cap>=4 active");
  eq(ids(await get("/rooms?minPrice=2000&maxPrice=5000")), ["5", "6", "7", "8", "9"], "2000-5000");
  eq(ids(await get("/rooms?active=false")), ["4", "12"], "active=false");
});
await test("1. GET /rooms", "invalid query -> 400", 4, async () => {
  validationError(await get("/rooms?type=VIP"), "query.type");
  validationError(await get("/rooms?active=yes"), "query.active");
  validationError(await get("/rooms?minPrice=abc"), "query.minPrice");
});

// ---------------- 2. availability ----------------
const avail = (id, i, o) => get(`/rooms/${id}/availability?checkIn=${i}&checkOut=${o}`);
await test("2. availability", "overlap rules", 10, async () => {
  const busy = await avail(9, "2027-03-03", "2027-03-05");
  status(busy, 200);
  eq(busy.data?.available, false, "room 9 03-03..03-05 overlaps bookings 5,6");
  const free = await avail(9, "2027-03-06", "2027-03-08");
  eq(free.data, { roomId: "9", roomNo: "301", checkIn: "2027-03-06", checkOut: "2027-03-08", nights: 2, available: true, totalPrice: 9000 }, "room 9 back-to-back");
  eq((await avail(1, "2027-01-08", "2027-01-10")).data?.available, true, "room 1 checkout on others' checkin");
  eq((await avail(1, "2027-01-12", "2027-01-14")).data?.available, false, "room 1 inside two bookings");
  eq((await avail(5, "2027-02-10", "2027-02-12")).data?.available, true, "room 5 cancelled booking ignored");
  eq((await avail(5, "2027-01-30", "2027-02-20")).data?.available, false, "room 5 covers booking 3");
  eq((await avail(4, "2028-01-01", "2028-01-02")).data?.available, false, "inactive room");
});
await test("2. availability", "404 / 400", 5, async () => {
  const nf = await avail(999, "2027-01-01", "2027-01-02");
  status(nf, 404);
  errorEnvelope(nf, "NOT_FOUND");
  validationError(await avail(9, "2027-03-06", "2027-03-06"), "query.checkOut");
  validationError(await get("/rooms/9/availability?checkOut=2027-03-08"), "query.checkIn");
  validationError(await avail(9, "06-03-2027", "2027-03-08"), "query.checkIn");
});

// ---------------- 3. POST /bookings ----------------
const body = { guestName: "dave", roomId: 9, checkIn: "2027-03-06", checkOut: "2027-03-08", guests: 2 };
let created = null;
await test("3. POST /bookings", "201 Created", 10, async () => {
  const r = await post("/bookings", body);
  status(r, 201);
  created = r.data;
  keys(r.data, BOOKING, "booking DTO");
  assert(typeof r.data.id === "string" && Number(r.data.id) >= 100, `id must be a string >= "100", got ${JSON.stringify(r.data.id)}`);
  eq({ ...r.data, id: "x" }, { id: "x", roomId: "9", roomNo: "301", guestName: "dave", checkIn: "2027-03-06", checkOut: "2027-03-08",
    nights: 2, guests: 2, totalPrice: 9000, status: "CONFIRMED" }, "created booking");
  eq((await avail(9, "2027-03-07", "2027-03-09")).data?.available, false, "room now busy");
});
await test("3. POST /bookings", "400 validation", 8, async () => {
  validationError(await post("/bookings", { ...body, checkOut: "2027-03-05" }), "body.checkOut");
  validationError(await post("/bookings", { ...body, checkIn: "2027-08-01", checkOut: "2027-08-16" }), "body.checkOut");
  validationError(await post("/bookings", { ...body, checkIn: "2027-13-01" }), "body.checkIn");
  validationError(await post("/bookings", { ...body, guests: 0 }), "body.guests");
  validationError(await post("/bookings", { ...body, status: "CANCELLED" }));
  validationError(await post("/bookings", { ...body, guestName: "   " }), "body.guestName");
});
await test("3. POST /bookings", "409 ROOM_UNAVAILABLE / CAPACITY_EXCEEDED, 404", 7, async () => {
  const ov = await post("/bookings", { ...body, checkIn: "2027-03-07", checkOut: "2027-03-09" });
  status(ov, 409, "overlap:");
  errorEnvelope(ov, "ROOM_UNAVAILABLE");
  const off = await post("/bookings", { guestName: "bob", roomId: 12, checkIn: "2028-01-01", checkOut: "2028-01-02", guests: 1 });
  status(off, 409, "inactive room:");
  errorEnvelope(off, "ROOM_UNAVAILABLE");
  const cap = await post("/bookings", { guestName: "bob", roomId: 1, checkIn: "2028-01-01", checkOut: "2028-01-02", guests: 3 });
  status(cap, 409, "capacity:");
  errorEnvelope(cap, "CAPACITY_EXCEEDED");
  const nf = await post("/bookings", { ...body, roomId: 999 });
  status(nf, 404, "unknown room:");
  errorEnvelope(nf, "NOT_FOUND");
});

// ---------------- 4. GET /bookings ----------------
await test("4. GET /bookings", "filters guestName / status / roomType, ordered by checkIn", 10, async () => {
  const r = await get("/bookings?guestName=alice");
  status(r, 200);
  eq(ids(r), ["1", "3", "7", "8", "10"], "alice");
  keys(r.data[0], BOOKING, "booking DTO");
  eq(r.data[0], { id: "1", roomId: "1", roomNo: "101", guestName: "alice", checkIn: "2027-01-10", checkOut: "2027-01-13",
    nights: 3, guests: 2, totalPrice: 3600, status: "CONFIRMED" }, "booking 1");
  eq(ids(await get("/bookings?guestName=alice&status=CONFIRMED")), ["1", "3", "8", "10"], "alice CONFIRMED");
  eq(ids(await get("/bookings?roomType=SUITE&guestName=bob")), ["5", "9"], "bob in suites");
  eq(ids(await get("/bookings?roomType=DELUXE,SUITE&status=CANCELLED&guestName=carol")), ["4"], "cancelled deluxe/suite");
});
await test("4. GET /bookings", "pagination + 400", 5, async () => {
  const p = await get("/bookings?guestName=alice&limit=2&page=2");
  eq([ids(p), p.json.pagination], [["7", "8"], { total: 5, page: 2, size: 2, totalPages: 3, hasNextPage: true, hasPrevPage: true }], "page 2");
  validationError(await get("/bookings?status=DONE"), "query.status");
  validationError(await get("/bookings?roomType=VIP"), "query.roomType");
  validationError(await get("/bookings?limit=21"), "query.limit");
});

// ---------------- 5. GET /rooms/:id ----------------
await test("5. GET /rooms/:id", "room + CONFIRMED bookings only", 7, async () => {
  const r = await get("/rooms/5");
  status(r, 200);
  eq(r.data, { id: "5", roomNo: "201", type: "DELUXE", pricePerNight: 2200, capacity: 2, isActive: true,
    bookings: [{ id: "3", guestName: "alice", checkIn: "2027-02-01", checkOut: "2027-02-05" }] }, "room 5 (cancelled booking 4 hidden)");
});
await test("5. GET /rooms/:id", "404 / 400", 3, async () => {
  const nf = await get("/rooms/999");
  status(nf, 404);
  errorEnvelope(nf, "NOT_FOUND");
  validationError(await get("/rooms/abc"), "params.id");
});

// ---------------- 6. PATCH /bookings/:id/cancel ----------------
await test("6. PATCH cancel", "200, room free again", 8, async () => {
  assert(created, "skipped: POST failed");
  const r = await patch(`/bookings/${created.id}/cancel`, undefined);
  status(r, 200);
  eq([r.data?.id, r.data?.status], [created.id, "CANCELLED"], "cancelled");
  eq((await avail(9, "2027-03-06", "2027-03-08")).data?.available, true, "room 9 free after cancel");
});
await test("6. PATCH cancel", "409 ALREADY_CANCELLED / 404 / 400", 7, async () => {
  const again = await patch(`/bookings/${created?.id ?? 4}/cancel`, undefined);
  status(again, 409);
  errorEnvelope(again, "ALREADY_CANCELLED");
  status(await patch("/bookings/99999/cancel", undefined), 404, "unknown:");
  validationError(await patch("/bookings/abc/cancel"), "params.id");
});

summary();
