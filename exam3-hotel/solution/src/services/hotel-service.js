import { prisma } from '../configs/prisma-client.js'
import { AppError } from '../middlewares/error-handler.js'
import { toSkip } from '../schemas/common-schema.js'
import { nightsBetween } from '../schemas/hotel-schema.js'

const ymd = d => d.toISOString().slice(0, 10)       // DATE -> 'YYYY-MM-DD'
const asDate = s => new Date(`${s}T00:00:00.000Z`)

// ---------------- rooms ----------------
const toRoom = ({ pricePerNight, ...r }) => ({ ...r, pricePerNight: Number(pricePerNight) })

export async function getRooms({ page, limit, type, minPrice, maxPrice, minCapacity, active }) {
    const where = {}
    if (type) where.type = { in: type }
    if (minPrice !== undefined || maxPrice !== undefined) where.pricePerNight = { gte: minPrice, lte: maxPrice }
    if (minCapacity !== undefined) where.capacity = { gte: minCapacity }
    if (active !== undefined) where.isActive = active
    const [rows, total] = await prisma.$transaction([
        prisma.rooms.findMany({ where, orderBy: { id: 'asc' }, ...toSkip({ page, limit }) }),
        prisma.rooms.count({ where }),
    ])
    return [rows.map(toRoom), total]
}

async function findRoom(id) {
    const room = await prisma.rooms.findUnique({ where: { id } })
    if (!room) throw new AppError(404, `Room with id '${id}' was not found`)
    return room
}

// relation: เอาเฉพาะ booking ที่ CONFIRMED ติดมากับห้อง
export async function getRoom(id) {
    const room = await prisma.rooms.findUnique({
        where: { id },
        include: { bookings: { where: { status: 'CONFIRMED' }, orderBy: { checkIn: 'asc' },
            select: { id: true, guestName: true, checkIn: true, checkOut: true } } },
    })
    if (!room) throw new AppError(404, `Room with id '${id}' was not found`)
    const { bookings, ...r } = room
    return { ...toRoom(r), bookings: bookings.map(b => ({ ...b, checkIn: ymd(b.checkIn), checkOut: ymd(b.checkOut) })) }
}

// ช่วง [in, out) ซ้อนกัน: existing.checkIn < new.checkOut AND existing.checkOut > new.checkIn
const overlapping = (roomId, checkIn, checkOut) => prisma.bookings.count({
    where: { roomId, status: 'CONFIRMED', checkIn: { lt: asDate(checkOut) }, checkOut: { gt: asDate(checkIn) } },
})

export async function availability(id, { checkIn, checkOut }) {
    const room = await findRoom(id)
    const nights = nightsBetween(checkIn, checkOut)
    const available = room.isActive && (await overlapping(room.id, checkIn, checkOut)) === 0
    return { roomId: room.id, roomNo: room.roomNo, checkIn, checkOut, nights, available,
        totalPrice: Number(room.pricePerNight) * nights }
}

// ---------------- bookings ----------------
const bookingInclude = { room: { select: { roomNo: true, pricePerNight: true } } }
const toBooking = ({ room, checkIn, checkOut, createdAt, ...b }) => {
    const nights = nightsBetween(checkIn, checkOut)
    return { id: b.id, roomId: b.roomId, roomNo: room.roomNo, guestName: b.guestName,
        checkIn: ymd(checkIn), checkOut: ymd(checkOut), nights, guests: b.guests,
        totalPrice: Number(room.pricePerNight) * nights, status: b.status }
}

export async function createBooking({ guestName, roomId, checkIn, checkOut, guests }) {
    const room = await findRoom(BigInt(roomId))
    if (guests > room.capacity)
        throw new AppError(409, `Room ${room.roomNo} allows at most ${room.capacity} guests`, 'CAPACITY_EXCEEDED')
    if (!room.isActive || (await overlapping(room.id, checkIn, checkOut)) > 0)
        throw new AppError(409, `Room ${room.roomNo} is not available for ${checkIn} - ${checkOut}`, 'ROOM_UNAVAILABLE')
    const row = await prisma.bookings.create({
        data: { roomId: room.id, guestName,
            checkIn: asDate(checkIn), checkOut: asDate(checkOut), guests },
        include: bookingInclude,
    })
    return toBooking(row)
}

export async function getBookings({ page, limit, guestName, status, roomType }) {
    const where = { guestName, status }                       // undefined = Prisma ไม่ใส่เงื่อนไข
    if (roomType) where.room = { type: { in: roomType } }     // filter ข้าม relation
    const [rows, total] = await prisma.$transaction([
        prisma.bookings.findMany({ where, include: bookingInclude, orderBy: [{ checkIn: 'asc' }, { id: 'asc' }], ...toSkip({ page, limit }) }),
        prisma.bookings.count({ where }),
    ])
    return [rows.map(toBooking), total]
}

export async function cancelBooking(id) {
    const row = await prisma.bookings.findUnique({ where: { id } })
    if (!row) throw new AppError(404, `Booking with id '${id}' was not found`)
    if (row.status === 'CANCELLED') throw new AppError(409, `Booking '${id}' is already cancelled`, 'ALREADY_CANCELLED')
    return toBooking(await prisma.bookings.update({ where: { id }, data: { status: 'CANCELLED' }, include: bookingInclude }))
}
