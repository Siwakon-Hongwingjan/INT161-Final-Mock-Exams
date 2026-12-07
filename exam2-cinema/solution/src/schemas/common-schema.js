import { z } from 'zod';

// params/query เป็น string เสมอ -> coerce เป็น number
export const intId = z.coerce.number().int().positive().max(2_147_483_647);
export const idParamsSchema = z.strictObject({ id: intId });

export const text = (max, min = 1) => z.string().trim().min(min).max(max);

export const pagination = (maxLimit = 50, defLimit = 10) => ({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(maxLimit).default(defLimit),
});

export const booleanQuery = z.enum(['true', 'false']).transform(v => v === 'true');

// PUT/PATCH: ทุก field ไม่บังคับ แต่ต้องมีอย่างน้อย 1
export const nonEmptyPatch = schema => schema.partial().refine(
    data => Object.values(data).some(v => v !== undefined),
    { message: 'At least one field is required' },
);

export const toSkip = ({ page, limit }) => ({ skip: (page - 1) * limit, take: limit });
