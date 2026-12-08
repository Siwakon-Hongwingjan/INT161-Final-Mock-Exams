// src/schemas/sample-zod-schema.js
import {z} from 'zod';
import {
    idSchema,
    text,
    priceSchema,
    dateSchema,
    paginationFields,
    nonEmptyPatch, booleanQuery, capitalText,
} from './common-schema.js';

const nonNegativeInt = z.number()
    .int()
    .min(0)
    .max(2_147_483_647);

export const productCreateSchema = z.strictObject({
    sku: text(50),
    name: text(150),
    brandId: idSchema,
    category: text(50),
    price: priceSchema,
    ramGb: nonNegativeInt,
    storageGb: nonNegativeInt,
    color: text(50),

    // ใช้ default จาก Prisma/DB เมื่อไม่ได้ส่งมาตอน create
    stockQuantity: nonNegativeInt.optional(),
    status: text(30).optional(),

    releaseDate: dateSchema.nullable().optional(),
});

export const productUpdateSchema = nonEmptyPatch(productCreateSchema);

// Filtering 3 fields
export const productQuerySchema = z.strictObject({
    brandId: idSchema.optional(),
    name: text(50, 4).optional(),
    color: text(30).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
})
    .refine(
        query =>
            (query.minPrice !== undefined) === (query.maxPrice !== undefined),
        {
            message: 'Provide both minPrice and maxPrice, or neither',
            path: ['minPrice'],
        },
    )
    .transform(query => {
        const {minPrice, maxPrice} = query;

        // ไม่ได้กรองราคา
        if (minPrice === undefined || maxPrice === undefined) {
            return query;
        }

        // ราคาแต่ละค่าได้ผ่าน validation แล้ว
        if (minPrice > maxPrice) {
            return {
                ...query,
                minPrice: maxPrice,
                maxPrice: minPrice,
            };
        }

        return query;
    });