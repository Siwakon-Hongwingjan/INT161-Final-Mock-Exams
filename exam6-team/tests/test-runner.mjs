// Usage: node tests/test-runner.mjs [studentId] [port]
import { get, post, put, del, test, start, summary, status, eq,
  errorEnvelope, validationError } from "./harness.mjs";

await start("MOCK FINAL 6 : Team Tasks API (Prisma operators)");
// นับเฉพาะข้อมูลตั้งต้น (id 1-8) เพื่อให้รันซ้ำได้
const seed = async (path) => {
  const r = await get(path);
  status(r, 200, path);
  return r.data.map((x) => x.id).filter((id) => id <= 8);
};
const stamp = Date.now();
const email = `mock-${stamp}@mock.dev`;
const body = { name: "Mock One", role: "QA", salary: 1000, teamId: 3 };
let created = null;

await test("0. Identity", "GET /student-info", 10, async () => {
  const r = await get("/student-info?ip=127.0.0.1&time=now");
  status(r, 200);
  eq(r.data, { studentId: "6812346789", name: "Practice Student", secretKey: "FX6-KEY", ip: "127.0.0.1", time: "now" }, "data");
});

await test("1. GET /members", "startsWith / endsWith / notIn / not", 15, async () => {
  eq(await seed("/members?namePrefix=An"), [1, 2], "namePrefix");
  eq(await seed("/members?emailDomain=@corp.co.th"), [2, 4, 7], "emailDomain");
  eq(await seed("/members?excludeIds=1,2,3&limit=50"), [4, 5, 6, 7, 8], "excludeIds");
  eq(await seed("/members?excludeRole=DEV&limit=50"), [1, 5, 6, 7], "excludeRole");
  eq(await seed("/members?emailDomain=@int161.dev&excludeRole=LEAD&excludeIds=3"), [6, 8], "combined");
  const r = await get("/members?emailDomain=@int161.dev&limit=2&page=2");
  eq(r.data, [
    { id: 5, email: "dao@int161.dev", name: "Dao", role: "LEAD", salary: 58000, team: "Frontend" },
    { id: 6, email: "ekk@int161.dev", name: "Ekk", role: "QA", salary: 35000, team: "QA" }], "DTO page 2");
  eq(r.json.pagination?.total, 5, "total");
});
await test("1. GET /members", "400", 5, async () => {
  validationError(await get("/members?excludeIds=a"), "query.excludeIds");
  validationError(await get("/members?excludeRole=BOSS"), "query.excludeRole");
});

await test("2. by-relation", "some / every / none", 15, async () => {
  const q = "/members/by-relation?limit=50&";
  eq(await seed(q + "anyTask=TODO"), [2, 3, 6, 8], "some");
  eq(await seed(q + "allTasks=DONE"), [1, 5, 7], "every");
  eq(await seed(q + "noTask=DOING"), [1, 3, 5, 6, 7, 8], "none");
});
await test("2. by-relation", "is / isNot", 10, async () => {
  const q = "/members/by-relation?limit=50&";
  eq(await seed(q + "team=Backend"), [1, 2, 3], "is");
  eq(await seed(q + "notTeam=Backend"), [4, 5, 6, 7, 8], "isNot");
  eq(await seed(q + "team=Backend&anyTask=TODO"), [2, 3], "is + some");
});

await test("3. POST /members", "201 + connect", 8, async () => {
  const r = await post("/members", { ...body, email: ` ${email.toUpperCase()} ` });
  status(r, 201);
  created = r.data;
  eq({ ...r.data, id: 0 }, { id: 0, email, name: "Mock One", role: "QA", salary: 1000, team: "QA" }, "created");
});
await test("3. POST /members", "404 / 409 / 400", 7, async () => {
  status(await post("/members", { ...body, email: `x-${email}`, teamId: 999 }), 404, "team 999:");
  status(await post("/members", { ...body, email: "anan@int161.dev" }), 409, "duplicate:");
  validationError(await post("/members", { ...body, email: "bad" }), "body.email");
});

await test("4. PUT /members/:email", "upsert update + create", 10, async () => {
  const u = await put(`/members/${email}`, { ...body, name: "Mock Two", salary: 2000 });
  status(u, 200, "update:");
  eq(u.data, { ...created, name: "Mock Two", salary: 2000 }, "updated");
  const c = await put(`/members/new-${email}`, { name: "Mock New", role: "DEV", salary: 500 });
  status(c, 200, "create:");
  eq([c.data.email, c.data.team], [`new-${email}`, null], "created");
  validationError(await put("/members/bad", body), "params.email");
});

await test("5. POST tasks", "createMany", 10, async () => {
  const tasks = [{ title: "A", points: 3 }, { title: "B", points: 5, status: "DONE" }];
  const r = await post(`/members/${created?.id}/tasks`, { tasks });
  status(r, 201);
  eq(r.data, { created: 2 }, "data");
  status(await post("/members/999999/tasks", { tasks }), 404, "unknown member:");
  validationError(await post(`/members/${created.id}/tasks`, { tasks: [] }), "body.tasks");
});

await test("6. DELETE tasks", "deleteMany", 5, async () => {
  eq((await del(`/members/${created?.id}/tasks?status=DONE`)).data, { deleted: 1 }, "status=DONE");
  eq((await del(`/members/${created.id}/tasks`)).data, { deleted: 1 }, "all");
  const nf = await del("/members/999999/tasks");
  status(nf, 404);
  errorEnvelope(nf, "NOT_FOUND");
});

await test("7. stats/salary", "aggregate", 8, async () => {
  eq((await get("/stats/salary?teamId=1")).data,
    { count: 3, total: 145000, average: 48333.33, min: 40000, max: 60000 }, "team 1");
  eq((await get("/stats/salary?teamId=999")).data,
    { count: 0, total: null, average: null, min: null, max: null }, "empty");
});

await test("8. stats/tasks", "groupBy", 7, async () => {
  eq((await get("/stats/tasks")).data, [
    { status: "TODO", count: 5, points: 11 },
    { status: "DOING", count: 2, points: 13 },
    { status: "DONE", count: 4, points: 21 }], "groups (ถ้าไม่ตรง ให้ import ฐานข้อมูลใหม่)");
});

summary();
