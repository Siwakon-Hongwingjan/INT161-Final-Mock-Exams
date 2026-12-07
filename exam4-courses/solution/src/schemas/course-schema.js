import { z } from 'zod';
import { text, pagination, booleanQuery } from './common-schema.js';

const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

export const courseQuerySchema = z.strictObject({
    ...pagination(30, 6),
    q: text(50).optional(),
    level: z.string().transform(s => s.split(',')).pipe(z.array(z.enum(LEVELS))).optional(),
    free: booleanQuery.optional(),
    instructorId: z.coerce.number().int().min(1).optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc', 'title']).default('newest'),
});

const email = z.string().trim().toLowerCase().pipe(z.email());

export const enrollSchema = z.strictObject({ studentName: text(100), studentEmail: email });

export const cursorQuerySchema = z.strictObject({
    studentEmail: email,
    take: z.coerce.number().int().min(1).max(20).default(5),
    cursor: z.coerce.number().int().min(1).optional(),
});

export const courseCreateSchema = z.strictObject({
    // trim + uppercase ก่อน แล้วค่อยตรวจรูปแบบ
    code: z.string().trim().toUpperCase().regex(/^[A-Z]{3}\d{3}$/, 'code must look like ABC123'),
    title: text(150),
    description: z.string().max(2000).nullable().optional(),
    level: z.enum(LEVELS),
    price: z.number().min(0).max(99999),
    capacity: z.number().int().min(1).max(500),
    instructorId: z.number().int().min(1),
});
