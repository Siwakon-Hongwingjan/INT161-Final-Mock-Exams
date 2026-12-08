import { prisma } from '../configs/prisma-client.js'
import { AppError } from '../middlewares/error-handler.js'
import { toSkip } from '../schemas/common-schema.js'

const memberSelect = { id: true, email: true, name: true, role: true, salary: true, team: { select: { name: true } } }
const toMember = ({ salary, team, ...m }) => ({ ...m, salary: Number(salary), team: team?.name ?? null })

async function list(where, page) {
    const [rows, total] = await prisma.$transaction([
        prisma.members.findMany({ where, select: memberSelect, orderBy: { id: 'asc' }, ...toSkip(page) }),
        prisma.members.count({ where }),
    ])
    return [rows.map(toMember), total]
}

// ค่า undefined = Prisma ข้ามเงื่อนไขนั้นให้เอง
export const getAll = ({ namePrefix, emailDomain, excludeIds, excludeRole, ...page }) => list({
    name: { startsWith: namePrefix },
    email: { endsWith: emailDomain },
    id: { notIn: excludeIds },
    role: { not: excludeRole },
}, page)

export function getByRelation({ anyTask, allTasks, noTask, team, notTeam, ...page }) {
    const and = []
    if (anyTask) and.push({ tasks: { some: { status: anyTask } } })
    if (allTasks) and.push({ tasks: { every: { status: allTasks } } })
    if (noTask) and.push({ tasks: { none: { status: noTask } } })
    if (team) and.push({ team: { is: { name: team } } })
    if (notTeam) and.push({ team: { isNot: { name: notTeam } } })
    return list({ AND: and }, page)
}

const toData = ({ teamId, ...d }) => ({ ...d, ...(teamId && { team: { connect: { id: teamId } } }) })

// ทีมไม่มี -> P2025 -> 404, email ซ้ำ -> P2002 -> 409
export const create = async data =>
    toMember(await prisma.members.create({ data: toData(data), select: memberSelect }))

export const upsert = async (email, data) => toMember(await prisma.members.upsert({
    where: { email },
    update: toData(data),
    create: { email, ...toData(data) },
    select: memberSelect,
}))

async function assertMember(id) {
    if (!(await prisma.members.findUnique({ where: { id } })))
        throw new AppError(404, `Member with id '${id}' was not found`)
}

export async function addTasks(memberId, tasks) {
    await assertMember(memberId)
    const { count } = await prisma.tasks.createMany({ data: tasks.map(t => ({ ...t, memberId })) })
    return { created: count }
}

export async function removeTasks(memberId, status) {
    await assertMember(memberId)
    const { count } = await prisma.tasks.deleteMany({ where: { memberId, status } })
    return { deleted: count }
}

export async function salaryStats({ teamId }) {
    const r = await prisma.members.aggregate({
        where: { teamId },
        _count: true,
        _sum: { salary: true },
        _avg: { salary: true },
        _min: { salary: true },
        _max: { salary: true },
    })
    const num = v => v === null ? null : Math.round(Number(v) * 100) / 100
    return { count: r._count, total: num(r._sum.salary), average: num(r._avg.salary),
        min: num(r._min.salary), max: num(r._max.salary) }
}

export async function taskStats() {
    const rows = await prisma.tasks.groupBy({
        by: ['status'], _count: true, _sum: { points: true }, orderBy: { status: 'asc' },
    })
    return rows.map(r => ({ status: r.status, count: r._count, points: r._sum.points }))
}
