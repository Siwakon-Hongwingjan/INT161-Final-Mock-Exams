// src/schemas/common-schema.js
import {z} from 'zod';

// คอลัมน์ id เป็น INT -> คืน number (params/query เป็น string, body เป็น number)
export const idSchema = z.union([
    z.string().max(10).regex(/^[1-9]\d*$/),
    z.number(),
])
    .transform(Number)
    .pipe(z.number().int().positive().max(2_147_483_647));

export const idParamsSchema = z.strictObject({
    id: idSchema,
});

export const text = (max, min = 1) =>
    z.string().trim().min(min).max(max);

export const capitalText = z.string()
    .regex(/^[A-Z]{3}$/)

// โจทย์: ราคาใน body เป็น JSON number 0-9999999
export const priceSchema = z.number().min(0).max(9999999);

// minPrice / maxPrice ใน query เป็น string -> number >= 0
export const priceQuery = z.coerce.number().min(0);

// วันที่ YYYY-MM-DD -> Date (UTC)
export const dateSchema = z.iso.date()
    .transform(value => new Date(`${value}T00:00:00.000Z`));

const positiveQueryInteger = (max, min = 1) =>
    z.string()
        .max(10)
        .regex(/^[1-9]\d*$/, 'must be a positive integer')
        .transform(Number)
        .pipe(z.number().int().max(max).min(min));

export const paginationFields = {
    page: positiveQueryInteger(1_000_000).default(1),
    limit: positiveQueryInteger(50).default(10),
};

export const booleanQuery = z.enum(['true', 'false'])
    .transform(value => value === 'true');

export const nonEmptyPatch = schema =>
    schema.partial().refine(
        data => Object.values(data).some(value => value !== undefined),
        {message: 'At least one field is required'},
    );
