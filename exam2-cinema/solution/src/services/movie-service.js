import { prisma } from '../configs/prisma-client.js'
import { AppError } from '../middlewares/error-handler.js'
import { toSkip } from '../schemas/common-schema.js'

// enum ของ Prisma ใช้ PG_13 แต่ API ใช้ 'PG-13'
const toDb = r => r?.replace('-', '_')
const fromDb = r => r.replace('_', '-')

const detailSelect = {
    id: true, title: true, releaseYear: true, durationMin: true, rating: true, ageRating: true,
    genre: { select: { id: true, name: true } },
}
const toDetail = m => ({ ...m, rating: Number(m.rating), ageRating: fromDb(m.ageRating) })

const summarySelect = { id: true, title: true, releaseYear: true, rating: true, genre: { select: { name: true } } }
const toSummary = ({ genre, rating, ...m }) => ({ ...m, rating: Number(rating), genre: genre.name })

export async function getByGenre(genreId, { page, limit }) {
    await assertGenre(genreId)      // ไม่มี genre -> 404 (ไม่ใช่ list ว่าง)
    const where = { genreId }
    const [rows, total] = await prisma.$transaction([
        prisma.movies.findMany({ where, select: summarySelect, orderBy: { id: 'asc' }, ...toSkip({ page, limit }) }),
        prisma.movies.count({ where }),
    ])
    return [rows.map(toSummary), total]
}

export async function getAll({ page, limit, genreId, minYear, maxYear, ageRating, sortBy, order }) {
    const where = {}
    if (genreId !== undefined) where.genreId = genreId
    if (minYear !== undefined || maxYear !== undefined) where.releaseYear = { gte: minYear, lte: maxYear }
    if (ageRating) where.ageRating = { in: ageRating.map(toDb) }

    const [rows, total] = await prisma.$transaction([
        prisma.movies.findMany({
            where,
            select: summarySelect,
            orderBy: [{ [sortBy]: order }, { id: 'asc' }],      // id ต่อท้ายให้ผลคงที่
            ...toSkip({ page, limit }),
        }),
        prisma.movies.count({ where }),
    ])
    return [rows.map(toSummary), total]
}

export async function getOne(id) {
    const row = await prisma.movies.findUnique({ where: { id }, select: detailSelect })
    if (!row) throw new AppError(404, `Movie with id '${id}' was not found`)
    return toDetail(row)
}

async function assertGenre(genreId) {
    if (genreId !== undefined && !(await prisma.genres.findUnique({ where: { id: genreId } })))
        throw new AppError(404, `Genre with id '${genreId}' was not found`)
}

// ไม่มี UNIQUE ใน DB -> เช็คเอง (collation _ci ทำให้ไม่สนตัวพิมพ์)
async function assertNotDuplicate(title, releaseYear, exceptId) {
    const dup = await prisma.movies.findFirst({
        where: { title, releaseYear, ...(exceptId && { NOT: { id: exceptId } }) },
    })
    if (dup) throw new AppError(409, `Movie '${dup.title}' (${releaseYear}) already exists`, 'DUPLICATE_RESOURCE')
}

const toData = ({ ageRating, ...d }) => ({ ...d, ...(ageRating && { ageRating: toDb(ageRating) }) })

export async function create(data) {
    await assertGenre(data.genreId)
    await assertNotDuplicate(data.title, data.releaseYear)
    return toDetail(await prisma.movies.create({ data: toData(data), select: detailSelect }))
}

export async function update(id, data) {
    const current = await getOne(id)
    await assertGenre(data.genreId)
    await assertNotDuplicate(data.title ?? current.title, data.releaseYear ?? current.releaseYear, id)
    return toDetail(await prisma.movies.update({ where: { id }, data: toData(data), select: detailSelect }))
}

export async function remove(id) {
    await getOne(id)
    await prisma.movies.delete({ where: { id } })
}
