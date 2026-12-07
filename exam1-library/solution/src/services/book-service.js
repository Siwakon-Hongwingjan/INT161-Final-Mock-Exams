import { prisma } from '../configs/prisma-client.js'
import { AppError } from '../middlewares/error-handler.js'
import { toSkip } from '../schemas/common-schema.js'

const summarySelect = { id: true, isbn: true, title: true, price: true, author: { select: { name: true } } }
const detailSelect = {
    id: true, isbn: true, title: true, price: true, publishedYear: true, stock: true,
    author: { select: { id: true, name: true, nationality: true } },
}
// Decimal -> number, author object -> ชื่อ
const toSummary = ({ author, price, ...b }) => ({ ...b, price: Number(price), author: author.name })
const toDetail = b => ({ ...b, price: Number(b.price) })

export async function getAll({ page, limit, authorId, q }) {
    const where = {}
    if (authorId !== undefined) where.authorId = authorId
    if (q !== undefined) where.title = { contains: q }
    const [rows, total] = await prisma.$transaction([
        prisma.books.findMany({ select: summarySelect, where, orderBy: { id: 'asc' }, ...toSkip({ page, limit }) }),
        prisma.books.count({ where }),
    ])
    return [rows.map(toSummary), total]
}

export async function getOne(id) {
    const row = await prisma.books.findUnique({ where: { id }, select: detailSelect })
    if (!row) throw new AppError(404, `Book with id '${id}' was not found`)
    return toDetail(row)
}

async function assertAuthor(authorId) {
    if (authorId === undefined) return
    const author = await prisma.authors.findUnique({ where: { id: authorId } })
    if (!author) throw new AppError(404, `Author with id '${authorId}' was not found`)
}

export async function create(data) {
    await assertAuthor(data.authorId)
    return toDetail(await prisma.books.create({ data, select: detailSelect }))   // isbn ซ้ำ -> P2002 -> 409
}

export async function update(id, data) {
    await getOne(id)                 // 404 ก่อน (ข้อความชัดกว่า P2025)
    await assertAuthor(data.authorId)
    return toDetail(await prisma.books.update({ where: { id }, data, select: detailSelect }))
}

export async function remove(id) {
    await getOne(id)
    await prisma.books.delete({ where: { id } })
}
