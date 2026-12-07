import { prisma } from '../configs/prisma-client.js'
import { AppError } from '../middlewares/error-handler.js'
import { toSkip } from '../schemas/common-schema.js'

// '-price' -> [{ price: 'desc' }, { id: 'asc' }]
const orderByOf = sort => {
    const desc = sort.startsWith('-')
    const field = sort.replace('-', '')
    return field === 'id' ? [{ id: 'asc' }] : [{ [field]: desc ? 'desc' : 'asc' }, { id: 'asc' }]
}
const productSelect = { id: true, sku: true, name: true, price: true, stock: true, category: { select: { name: true } } }
const toProduct = ({ category, price, ...p }) => ({ ...p, price: Number(price), category: category.name })

export async function getAll({ page, limit, q, categoryId, minPrice, maxPrice, inStock, sort }) {
    const where = { isActive: true }
    if (q) where.OR = [{ name: { contains: q } }, { sku: { contains: q } }]
    if (categoryId !== undefined) where.categoryId = categoryId
    if (minPrice !== undefined || maxPrice !== undefined) where.price = { gte: minPrice, lte: maxPrice }
    if (inStock !== undefined) where.stock = inStock ? { gt: 0 } : 0
    const [rows, total] = await prisma.$transaction([
        prisma.products.findMany({ where, select: productSelect, orderBy: orderByOf(sort), ...toSkip({ page, limit }) }),
        prisma.products.count({ where }),
    ])
    return [rows.map(toProduct), total]
}

export async function create(data) {
    if (!(await prisma.categories.findUnique({ where: { id: data.categoryId } })))
        throw new AppError(404, `Category with id '${data.categoryId}' was not found`)
    return toProduct(await prisma.products.create({ data, select: productSelect }))   // sku ซ้ำ -> P2002 -> 409
}

export async function remove(id) {
    if (!(await prisma.products.findUnique({ where: { id } })))
        throw new AppError(404, `Product with id '${id}' was not found`)
    await prisma.products.delete({ where: { id } })        // มี order_items อ้างอยู่ -> P2003 -> 409
}
