import { prisma } from '../configs/prisma-client.js'
import { AppError } from '../middlewares/error-handler.js'
import { toSkip } from '../schemas/common-schema.js'

const orderInclude = {
    items: { orderBy: { id: 'asc' }, include: { product: { select: { sku: true, name: true } } } },
}
const toOrder = o => ({
    id: o.id, customerName: o.customerName, status: o.status, total: Number(o.total), createdAt: o.createdAt,
    items: o.items.map(i => ({
        productId: i.productId, sku: i.product.sku, name: i.product.name, quantity: i.quantity,
        unitPrice: Number(i.unitPrice), subtotal: Number(i.unitPrice) * i.quantity,
    })),
})

// all-or-nothing: throw ใน callback -> Prisma rollback ทั้งหมด
export async function create({ customerName, customerEmail, items }) {
    const order = await prisma.$transaction(async tx => {
        let total = 0
        const lines = []
        for (const { productId, quantity } of items) {
            const p = await tx.products.findFirst({ where: { id: productId, isActive: true } })
            if (!p) throw new AppError(404, `Product with id '${productId}' was not found`)
            // ตัด stock เฉพาะเมื่อยังพอ (กันสองคนสั่งพร้อมกัน)
            const { count } = await tx.products.updateMany({
                where: { id: productId, stock: { gte: quantity } },
                data: { stock: { decrement: quantity } },
            })
            if (count === 0) throw new AppError(409, `Not enough stock for '${p.sku}' (have ${p.stock}, need ${quantity})`, 'INSUFFICIENT_STOCK')
            total += Number(p.price) * quantity
            lines.push({ productId, quantity, unitPrice: p.price })
        }
        return tx.orders.create({
            data: { customerEmail, customerName, total, items: { create: lines } },
            include: orderInclude,
        })
    })
    return toOrder(order)
}

async function find(id) {
    const o = await prisma.orders.findUnique({ where: { id }, include: orderInclude })
    if (!o) throw new AppError(404, `Order with id '${id}' was not found`)
    return o
}

export const getOne = async id => toOrder(await find(id))

const nextDay = ymd => new Date(Date.parse(`${ymd}T00:00:00.000Z`) + 86_400_000)

export async function getAll({ page, limit, status, customerEmail, from, to }) {
    const where = {}
    if (status) where.status = { in: status }
    if (customerEmail) where.customerEmail = customerEmail
    if (from || to) where.createdAt = {
        ...(from && { gte: new Date(`${from}T00:00:00.000Z`) }),
        ...(to && { lt: nextDay(to) }),          // นับรวมทั้งวัน to
    }
    const [rows, total] = await prisma.$transaction([
        prisma.orders.findMany({
            where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], ...toSkip({ page, limit }),
            select: { id: true, customerName: true, status: true, total: true, createdAt: true, _count: { select: { items: true } } },
        }),
        prisma.orders.count({ where }),
    ])
    return [rows.map(({ _count, total, ...o }) => ({ ...o, total: Number(total), itemCount: _count.items })), total]
}

const ALLOWED = { PENDING: ['PAID', 'CANCELLED'], PAID: ['SHIPPED', 'CANCELLED'], SHIPPED: [], CANCELLED: [] }

export async function changeStatus(id, next) {
    const o = await find(id)
    if (!ALLOWED[o.status].includes(next))
        throw new AppError(409, `Cannot change order from ${o.status} to ${next}`, 'INVALID_STATUS_TRANSITION')
    const updated = await prisma.$transaction(async tx => {
        if (next === 'CANCELLED') {
            for (const i of o.items)   // คืน stock
                await tx.products.update({ where: { id: i.productId }, data: { stock: { increment: i.quantity } } })
        }
        return tx.orders.update({ where: { id }, data: { status: next }, include: orderInclude })
    })
    return toOrder(updated)
}
