// Usage: node tests/test-runner.mjs [studentId] [port]
import { get, post, patch, del, test, start, summary, status, eq, keys, assert,
  errorEnvelope, validationError } from "./harness.mjs";

await start("MOCK FINAL 2 : Cinema API (Beginner+)");
const SUMMARY = ["id", "title", "releaseYear", "rating", "genre"];
const DETAIL = ["id", "title", "releaseYear", "durationMin", "rating", "ageRating", "genre"];
const ids = (r) => (r.data ?? []).map((m) => m.id);
const TITLE = "Mock Exam: The Movie";

for (const m of (await get(`/movies?limit=20&minYear=2026`)).data ?? [])
  if (m.title.startsWith("Mock Exam")) await del(`/movies/${m.id}`);

await test("0. Identity", "GET /student-info?ip&time", 10, async () => {
  const time = new Date().toISOString();
  const r = await get(`/student-info?ip=10.0.0.7&time=${encodeURIComponent(time)}`);
  status(r, 200);
  eq(r.data, { studentId: "6812346789", name: "Practice Student", secretKey: "FX2-KEY", ip: "10.0.0.7", time }, "data");
});

// ---------------- 1. GET /movies ----------------
await test("1. GET /movies", "pagination (default limit 5)", 8, async () => {
  const r = await get("/movies");
  status(r, 200);
  eq(ids(r), [1, 2, 3, 4, 5], "page 1 ids");
  eq(r.json.pagination, { total: 30, page: 1, size: 5, totalPages: 6, hasNextPage: true, hasPrevPage: false }, "page 1");
  const last = await get("/movies?page=6");
  eq(ids(last), [26, 27, 28, 29, 30], "page 6 ids");
  eq(last.json.pagination, { total: 30, page: 6, size: 5, totalPages: 6, hasNextPage: false, hasPrevPage: true }, "page 6");
});
await test("1. GET /movies", "Summary DTO", 5, async () => {
  const r = await get("/movies?limit=1");
  keys(r.data[0], SUMMARY, "summary DTO");
  eq(r.data[0], { id: 1, title: "The Dark Knight", releaseYear: 2008, rating: 9, genre: "Action" }, "first movie");
});
await test("1. GET /movies", "filter genreId / year range / ageRating in", 6, async () => {
  eq(ids(await get("/movies?genreId=4&limit=20")), [2, 3, 12, 13, 20, 25], "genreId=4");
  const y = await get("/movies?minYear=2010&maxYear=2016&limit=20");
  eq([ids(y), y.json.pagination.total], [[2, 3, 7, 8, 13, 16, 19, 24, 26, 29], 10], "2010-2016");
  eq(ids(await get("/movies?ageRating=G,PG&limit=20")), [5, 6, 14, 15, 18, 21, 23, 26, 28, 30], "ageRating=G,PG");
  eq(ids(await get("/movies?ageRating=PG-13&genreId=1&limit=20")), [1, 17], "PG-13 action");
});
await test("1. GET /movies", "sortBy / order", 6, async () => {
  eq(ids(await get("/movies?sortBy=rating&order=desc")), [10, 1, 2, 11, 3], "rating desc");
  eq(ids(await get("/movies?sortBy=title&limit=3")), [13, 25, 15], "title asc");
  eq(ids(await get("/movies?genreId=5&sortBy=releaseYear&order=desc&limit=10")), [15, 26, 14, 30, 21, 5, 6], "animation newest");
  eq(ids(await get("/movies?genreId=4&minYear=2010&sortBy=rating&order=desc&limit=10")), [2, 3, 20, 25, 13], "sci-fi 2010+ by rating");
  eq(ids(await get("/movies?sortBy=rating&order=desc&page=2&limit=4")), [3, 12, 5, 4], "tie-break by id");
});
await test("1. GET /movies", "invalid query -> 400", 5, async () => {
  validationError(await get("/movies?sortBy=price"), "query.sortBy");
  validationError(await get("/movies?order=up"), "query.order");
  validationError(await get("/movies?minYear=2020&maxYear=2010"), "query.minYear");
  validationError(await get("/movies?ageRating=PG,X"), "query.ageRating");
  validationError(await get("/movies?limit=21"), "query.limit");
});

// ---------------- 2. GET /movies/:id ----------------
await test("2. GET /movies/:id", "Detail DTO", 7, async () => {
  const r = await get("/movies/4");
  status(r, 200);
  keys(r.data, DETAIL, "detail DTO");
  eq(r.data, { id: 4, title: "Parasite", releaseYear: 2019, durationMin: 132, rating: 8.5, ageRating: "R", genre: { id: 3, name: "Drama" } }, "movie 4");
  eq((await get("/movies/17")).data?.ageRating, "PG-13", "ageRating of movie 17");
});
await test("2. GET /movies/:id", "404 / 400", 3, async () => {
  const nf = await get("/movies/99999");
  status(nf, 404);
  errorEnvelope(nf, "NOT_FOUND");
  validationError(await get("/movies/-1"), "params.id");
});

// ---------------- 3. GET /me ----------------
await test("3. GET /genres/:id/movies", "pagination + DTO", 7, async () => {
  const r = await get("/genres/4/movies?limit=4&page=2");
  status(r, 200);
  eq(ids(r), [20, 25], "sci-fi page 2");
  eq(r.json.pagination, { total: 6, page: 2, size: 4, totalPages: 2, hasNextPage: false, hasPrevPage: true }, "pagination");
  keys(r.data[0], SUMMARY, "summary DTO");
  eq(r.data[0].genre, "Sci-Fi", "genre name");
});
await test("3. GET /genres/:id/movies", "404 / 400", 3, async () => {
  const nf = await get("/genres/99/movies");
  status(nf, 404);
  errorEnvelope(nf, "NOT_FOUND");
  validationError(await get("/genres/4/movies?limit=21"), "query.limit");
});

// ---------------- 4. POST /movies ----------------
const body = { title: `  ${TITLE}  `, genreId: 2, releaseYear: 2026, durationMin: 95, rating: 7.5 };
let createdId = null;
await test("4. POST /movies", "201 Created (default ageRating PG)", 10, async () => {
  const r = await post("/movies", body);
  status(r, 201);
  createdId = r.data?.id;
  keys(r.data, DETAIL, "created DTO");
  eq({ ...r.data, id: 0 }, { id: 0, title: TITLE, releaseYear: 2026, durationMin: 95, rating: 7.5, ageRating: "PG",
    genre: { id: 2, name: "Comedy" } }, "created movie");
  assert(createdId >= 100, `id from AUTO_INCREMENT expected >= 100, got ${createdId}`);
});
await test("4. POST /movies", "400 validation", 8, async () => {
  validationError(await post("/movies", { ...body, rating: 10.5 }), "body.rating");
  validationError(await post("/movies", { ...body, ageRating: "X" }), "body.ageRating");
  validationError(await post("/movies", { ...body, durationMin: 0 }), "body.durationMin");
  validationError(await post("/movies", { ...body, releaseYear: "2026" }), "body.releaseYear");
  validationError(await post("/movies", { ...body, director: "Nobody" }));
});
await test("4. POST /movies", "404 genre / 409 DUPLICATE_RESOURCE", 7, async () => {
  const nf = await post("/movies", { ...body, title: "Mock Exam X", genreId: 99 });
  status(nf, 404, "genreId 99:");
  errorEnvelope(nf, "NOT_FOUND");
  const dup = await post("/movies", { ...body, title: "inception", releaseYear: 2010 });
  status(dup, 409, "duplicate (case-insensitive):");
  errorEnvelope(dup, "DUPLICATE_RESOURCE");
  status(await post("/movies", { ...body, title: "Inception", releaseYear: 2011 }).then(async (r) => {
    if (r.data?.id) await del(`/movies/${r.data.id}`);
    return r;
  }), 201, "same title different year:");
});

// ---------------- 5. PATCH /movies/:id ----------------
await test("5. PATCH /movies/:id", "200 partial update", 10, async () => {
  assert(createdId, "skipped: POST failed");
  const r = await patch(`/movies/${createdId}`, { rating: 8.1, ageRating: "PG-13" });
  status(r, 200);
  eq([r.data.title, r.data.rating, r.data.ageRating, r.data.durationMin], [TITLE, 8.1, "PG-13", 95], "patched");
  status(await patch(`/movies/${createdId}`, { title: TITLE }), 200, "same title on itself:");
});
await test("5. PATCH /movies/:id", "409 duplicate with other / 404 / 400", 5, async () => {
  assert(createdId, "skipped: POST failed");
  const dup = await patch(`/movies/${createdId}`, { title: "Inception", releaseYear: 2010 });
  status(dup, 409);
  errorEnvelope(dup, "DUPLICATE_RESOURCE");
  const dup2 = await patch("/movies/2", { releaseYear: 2008, title: "The Dark Knight" });
  status(dup2, 409, "movie 2 -> movie 1 title/year:");
  status(await patch("/movies/99999", { rating: 1 }), 404, "unknown id:");
  validationError(await patch(`/movies/${createdId}`, {}));
});

// ---------------- 6. DELETE /movies/:id ----------------
await test("6. DELETE /movies/:id", "204", 5, async () => {
  assert(createdId, "skipped: POST failed");
  status(await del(`/movies/${createdId}`), 204);
  status(await get(`/movies/${createdId}`), 404, "GET after delete:");
});
await test("6. DELETE /movies/:id", "404 / 400", 5, async () => {
  const r = await del("/movies/99999");
  status(r, 404);
  errorEnvelope(r, "NOT_FOUND");
  validationError(await del("/movies/abc"), "params.id");
});

summary();
