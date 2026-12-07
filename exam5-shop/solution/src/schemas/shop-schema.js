import { z } from 'zod';
import { text, pagination, booleanQuery } from './common-schema.js';

const money = z.coerce.number().min(0);
const minLeMax = [
    q => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { path: ['minPrice'], message: 'minPrice must be <= maxPrice' },
];

export const productQuerySchema = z.strictObject({
    ...pagination(50, 10),
    q: text(50).optional(),
    categoryId: z.coerce.number().int().min(1).optional(),
    minPrice: money.optional(),
    maxPrice: money.optional(),
    inStock: booleanQuery.optional(),
    sort: z.enum(['id', 'price', '-price', 'name', '-name']).default('id'),
}).refine(...minLeMax);

export const productCreateSchema = z.strictObject({
    sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{4,20}$/, 'sku must be 4-20 of A-Z, 0-9, -'),
    name: text(150),
    categoryId: z.number().int().min(1),
    price: z.number().min(0).max(9_999_999),
    stock: z.number().int().min(0),
});

const email = z.string().trim().toLowerCase().pipe(z.email());

export const orderCreateSchema = z.strictObject({
    customerName: text(100),
    customerEmail: email,
    items: z.array(z.strictObject({
        productId: z.number().int().min(1),
        quantity: z.number().int().min(1).max(20),
    })).min(1).max(10)
        .refine(items => new Set(items.map(i => i.productId)).size === items.length,
            { message: 'Duplicate productId in items' }),
});

const STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'CANCELLED'];
export const orderQuerySchema = z.strictObject({
    ...pagination(50, 10),
    status: z.string().transform(s => s.split(',')).pipe(z.array(z.enum(STATUSES))).optional(),
    customerEmail: email.optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
});

export const orderStatusSchema = z.strictObject({ status: z.enum(['PAID', 'SHIPPED', 'CANCELLED']) });
