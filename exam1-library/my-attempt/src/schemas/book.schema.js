import { z } from "zod";
import { paginationFields, nonEmptyPatch } from "./common-schema.js";

export const bookQuerySchema = z.strictObject({
  ...paginationFields, // starter ไม่มี pagination() เป็นฟังก์ชัน
  authorId: z.coerce.number().int().min(1).optional(),
  q: z.string().trim().min(1).optional(),
});

export const bookCreateSchema = z.strictObject({
  isbn: z.string().regex(/^\d{13}$/, "ISBN must be exactly 13 digits"),
  title: z.string().trim().min(1).max(200), // หรือ import { text } มาใช้ก็ได้: text(200)
  authorId: z.number().int().min(1), // body เป็น JSON number ไม่ต้อง coerce
  price: z.number().min(0).max(99999.99),
  publishedYear: z.number().int().min(1450).max(new Date().getFullYear()),
  stock: z.number().int().min(0).optional(),
});

export const bookUpdateSchema = nonEmptyPatch(bookCreateSchema);
