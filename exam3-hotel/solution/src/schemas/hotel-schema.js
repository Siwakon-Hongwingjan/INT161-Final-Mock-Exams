import { z } from 'zod';
import { text, pagination, booleanQuery } from './common-schema.js';

export const bigIdParams = z.strictObject({ id: z.coerce.bigint().positive() });

const DAY = 86_400_000;
export const nightsBetween = (checkIn, checkOut) => Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / DAY);

const ROOM_TYPES = ['STANDARD', 'DELUXE', 'SUITE'];
const roomTypes = z.string().transform(s => s.split(',')).pipe(z.array(z.enum(ROOM_TYPES)));
const money = z.coerce.number().min(0);

export const roomQuerySchema = z.strictObject({
    ...pagination(20, 10),
    type: roomTypes.optional(),
    minPrice: money.optional(),
    maxPrice: money.optional(),
    minCapacity: z.coerce.number().int().min(1).optional(),
    active: booleanQuery.optional(),
});

// ใช้ทั้ง availability (query) และ booking (body)
const stay = { checkIn: z.iso.date(), checkOut: z.iso.date() };
const checkOutAfterCheckIn = [
    s => nightsBetween(s.checkIn, s.checkOut) >= 1,
    { path: ['checkOut'], message: 'checkOut must be after checkIn' },
];

export const availabilityQuerySchema = z.strictObject(stay).refine(...checkOutAfterCheckIn);

export const bookingCreateSchema = z.strictObject({
    guestName: text(100),
    roomId: z.number().int().min(1),
    ...stay,
    guests: z.number().int().min(1).max(10),
})
    .refine(...checkOutAfterCheckIn)
    .refine(s => nightsBetween(s.checkIn, s.checkOut) <= 14, { path: ['checkOut'], message: 'Maximum stay is 14 nights' });

export const bookingQuerySchema = z.strictObject({
    ...pagination(20, 10),
    guestName: text(100).optional(),
    status: z.enum(['CONFIRMED', 'CANCELLED']).optional(),
    roomType: roomTypes.optional(),
});
