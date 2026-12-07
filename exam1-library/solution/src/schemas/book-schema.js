import { z } from 'zod';
import { text, pagination, nonEmptyPatch } from './common-schema.js';

export const bookQuerySchema = z.strictObject({
    ...pagination(50, 10),
    authorId: z.coerce.number().int().min(1).optional(),
    q: text(50).optional(),
});

export const bookCreateSchema = z.strictObject({
    isbn: z.string().regex(/^\d{13}$/, 'ISBN must be exactly 13 digits'),
    title: text(200),
    authorId: z.number().int().min(1),          // body ต้องเป็น JSON number (ไม่ coerce)
    price: z.number().min(0).max(99999.99),
    publishedYear: z.number().int().min(1450).max(new Date().getFullYear()),
    stock: z.number().int().min(0).optional(),
});

export const bookUpdateSchema = nonEmptyPatch(bookCreateSchema);
