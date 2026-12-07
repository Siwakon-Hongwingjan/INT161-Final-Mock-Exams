import { prisma } from '../configs/prisma-client.js'
import { AppError } from '../middlewares/error-handler.js'
import { toSkip } from '../schemas/common-schema.js'

const SORT = {
    newest: [{ id: 'desc' }],
    price_asc: [{ price: 'asc' }, { id: 'asc' }],
    price_desc: [{ price: 'desc' }, { id: 'asc' }],
    title: [{ title: 'asc' }, { id: 'asc' }],
}
const enrolledCount = { _count: { select: { enrollments: true } } }

export async function getAll({ page, limit, q, level, free, instructorId, sort }) {
    const where = { status: 'PUBLISHED' }
    if (q) where.OR = [{ title: { contains: q } }, { description: { contains: q } }, { code: { contains: q } }]
    if (level) where.level = { in: level }
    if (free !== undefined) where.price = free ? 0 : { gt: 0 }
    if (instructorId !== undefined) where.instructorId = instructorId

    const [rows, total] = await prisma.$transaction([
        prisma.courses.findMany({
            where,
            select: { id: true, code: true, title: true, level: true, price: true, capacity: true,
                instructor: { select: { name: true } }, ...enrolledCount },
            orderBy: SORT[sort],
            ...toSkip({ page, limit }),
        }),
        prisma.courses.count({ where }),
    ])
    return [rows.map(({ instructor, price, capacity, _count, ...c }) => ({
        ...c, price: Number(price), instructor: instructor.name, seatsLeft: capacity - _count.enrollments,
    })), total]
}

const detailSelect = {
    id: true, code: true, title: true, description: true, level: true, price: true, capacity: true, status: true,
    instructor: { select: { id: true, name: true, email: true } }, ...enrolledCount,
}
const toDetail = ({ price, _count, status, ...c }, withStatus = false) => ({
    ...c, price: Number(price), enrolled: _count.enrollments, seatsLeft: c.capacity - _count.enrollments,
    ...(withStatus && { status }),
})

async function findPublished(id) {
    const row = await prisma.courses.findFirst({ where: { id, status: 'PUBLISHED' }, select: detailSelect })
    if (!row) throw new AppError(404, `Course with id '${id}' was not found`)
    return row
}

export const getOne = async id => toDetail(await findPublished(id))

export async function enroll(courseId, { studentName, studentEmail }) {
    const course = await findPublished(courseId)
    const existing = await prisma.enrollments.findUnique({
        where: { courseId_studentEmail: { courseId, studentEmail } },
    })
    if (existing) throw new AppError(409, `${studentEmail} is already enrolled in ${course.code}`, 'ALREADY_ENROLLED')
    if (course._count.enrollments >= course.capacity)
        throw new AppError(409, `Course ${course.code} is full`, 'COURSE_FULL')

    const e = await prisma.enrollments.create({ data: { courseId, studentName, studentEmail } })
    return { enrollmentId: e.id, courseId, courseCode: course.code, studentName, studentEmail, enrolledAt: e.enrolledAt }
}

// ไม่พบ -> Prisma โยน P2025 -> error handler แปลงเป็น 404
export const drop = id => prisma.enrollments.delete({ where: { id } })

// cursor pagination: ดึงเกิน 1 แถวเพื่อรู้ว่ามีหน้าถัดไปไหม
export async function getEnrollments({ studentEmail, take, cursor }) {
    const rows = await prisma.enrollments.findMany({
        where: { studentEmail },
        orderBy: { id: 'asc' },
        take: take + 1,
        ...(cursor && { cursor: { id: cursor }, skip: 1 }),
        include: { course: { select: { code: true, title: true } } },
    })
    const page = rows.slice(0, take)
    return {
        data: page.map(e => ({ enrollmentId: e.id, courseId: e.courseId, code: e.course.code, title: e.course.title, enrolledAt: e.enrolledAt })),
        nextCursor: rows.length > take ? page.at(-1).id : null,
    }
}

export async function create(data) {
    if (!(await prisma.instructors.findUnique({ where: { id: data.instructorId } })))
        throw new AppError(404, `Instructor with id '${data.instructorId}' was not found`)
    const row = await prisma.courses.create({ data, select: detailSelect })   // code ซ้ำ -> P2002 -> 409
    return toDetail(row, true)
}
