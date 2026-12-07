// สร้าง JWT ไว้ทดสอบเองใน Postman/curl
// node tests/make-token.mjs [roles คั่นด้วย ,] [sub] [username]
//   node tests/make-token.mjs admin
//   node tests/make-token.mjs member u-alice alice
import { token } from "./harness.mjs";
const [roles = "", sub = "u-student-01", username = "student01"] = process.argv.slice(2);
console.log(token({ roles: roles ? roles.split(",") : [], sub, username }));
