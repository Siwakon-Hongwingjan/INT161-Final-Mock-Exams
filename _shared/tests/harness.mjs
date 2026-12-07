// Zero-dependency test harness (Node 18+). Used by tests/test-runner.mjs
// Usage: node tests/test-runner.mjs [studentId] [port]
import crypto from "node:crypto";

const C = { r: "\x1b[0m", g: "\x1b[32m", R: "\x1b[31m", y: "\x1b[33m", b: "\x1b[1m", d: "\x1b[90m" };
export const studentId = process.argv[2] || "6812346789";
export const base = `http://localhost:${process.argv[3] || 3000}`;
export const api = `${base}/api/${studentId}`;

// ---- JWT (ต้องตรงกับ .env ของนักศึกษา: JWT_SECRET / JWT_ISSUER / JWT_AUDIENCE) ----
export const JWT = {
  secret: process.env.JWT_SECRET || "int161-final-mock-secret-0123456789",
  issuer: process.env.JWT_ISSUER || "https://auth.int161.local/realms/mock",
  audience: process.env.JWT_AUDIENCE || "int161-api",
};
const b64u = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");

// token({ sub, roles, ... }) → JWT แบบเดียวกับที่ Keycloak ออก (แต่ sign ด้วย HS256)
export function token({ sub = "u-student-01", username = "student01", roles = [], expiresIn = 3600,
  issuer = JWT.issuer, audience = JWT.audience, secret = JWT.secret, typ = "Bearer", extra = {} } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64u({ alg: "HS256", typ: "JWT" });
  const payload = b64u({
    iss: issuer, aud: audience, sub, typ, iat: now, exp: now + expiresIn,
    preferred_username: username, realm_access: { roles }, ...extra,
  });
  const sig = crypto.createHmac("sha256", secret).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${sig}`;
}

export async function call(method, path, body, { auth, headers = {}, raw } = {}) {
  const h = { ...headers };
  if (body !== undefined) h["Content-Type"] ??= "application/json";
  if (auth) h.Authorization = auth.includes(" ") ? auth : `Bearer ${auth}`;
  const res = await fetch(api + path, {
    method, headers: h,
    body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, data: json?.data, text, headers: res.headers };
}
export const get = (p, o) => call("GET", p, undefined, o);
export const post = (p, b, o) => call("POST", p, b, o);
export const put = (p, b, o) => call("PUT", p, b, o);
export const patch = (p, b, o) => call("PATCH", p, b, o);
export const del = (p, o) => call("DELETE", p, undefined, o);

export function assert(cond, msg) { if (!cond) throw new Error(msg); }
// เทียบค่าแบบไม่สนลำดับ key ของ object (ลำดับใน array ยังสำคัญ)
const canon = (v) => Array.isArray(v) ? v.map(canon)
  : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v;
export function eq(actual, expected, what) {
  assert(JSON.stringify(canon(actual)) === JSON.stringify(canon(expected)),
    `${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
export function status(res, expected, what = "") {
  assert(res.status === expected,
    `${what} expected HTTP ${expected}, got ${res.status} ${res.text?.slice(0, 160) ?? ""}`.trim());
}
export function keys(obj, expected, what) {
  eq(Object.keys(obj || {}).sort(), [...expected].sort(), `${what} keys`);
}
// error envelope: { success:false, error:{ code, message } } (+ ตรวจ code ถ้าระบุ)
export function errorEnvelope(res, code) {
  assert(res.json?.success === false && res.json?.error?.code && res.json?.error?.message !== undefined,
    `error body must be {success:false, error:{code,message}}, got ${res.text?.slice(0, 200)}`);
  if (code) eq(res.json.error.code, code, "error.code");
}
// รูปแบบของ validate.js ใน template: 400 { success:false, code:'VALIDATION_FAILED', errors:[{field,message}] }
export function validationError(res, field) {
  status(res, 400);
  assert(res.json?.success === false && res.json?.code === "VALIDATION_FAILED",
    `body must be {success:false, code:'VALIDATION_FAILED', errors}, got ${res.text?.slice(0, 200)}`);
  const errors = res.json.errors;
  assert(Array.isArray(errors) && errors.length > 0, "errors must be a non-empty array");
  if (field) assert(errors.some((e) => e.field === field || e.field?.startsWith(field + ".")),
    `errors must contain field '${field}', got ${JSON.stringify(errors.map((e) => e.field))}`);
}

const results = [];
export async function test(category, name, points, fn) {
  process.stdout.write(`  • [${category}] ${name} ... `);
  try {
    await fn();
    results.push({ category, name, points, max: points });
    console.log(`${C.g}PASSED${C.r} (${points}/${points})`);
  } catch (e) {
    results.push({ category, name, points: 0, max: points, error: e.message });
    console.log(`${C.R}FAILED${C.r} (0/${points})\n    ${C.R}↳ ${e.message}${C.r}`);
  }
}
export async function start(title) {
  console.log(`\n${C.b}=== ${title} ===${C.r}\nTarget: ${api}`);
  try { await fetch(`${api}/student-info`, { signal: AbortSignal.timeout(3000) }); }
  catch { console.log(`${C.R}Cannot reach ${base} - run "npm start" first${C.r}`); process.exit(1); }
}
export function summary() {
  const total = results.reduce((a, r) => a + r.points, 0);
  const max = results.reduce((a, r) => a + r.max, 0);
  console.log("\n" + "-".repeat(56));
  for (const cat of [...new Set(results.map((r) => r.category))]) {
    const rs = results.filter((r) => r.category === cat);
    console.log(`  ${cat.padEnd(30)} ${rs.reduce((a, r) => a + r.points, 0)}/${rs.reduce((a, r) => a + r.max, 0)}`);
  }
  console.log("-".repeat(56));
  console.log(`${C.b}TOTAL: ${total} / ${max}  (คิดเต็ม 100)${C.r}\n`);
  process.exitCode = total === max ? 0 : 1;
}
