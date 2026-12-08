import express from "express"
import * as service from "../services/team-service.js"
import { validate } from "../middlewares/validate.js"
import { apiResponse } from "./api-response.js"
import { idParamsSchema } from "../schemas/common-schema.js"
import * as schema from "../schemas/team-schema.js"

const router = express.Router()

const list = fn => async (req, res) => {
    const q = res.locals.input.query
    const [rows, total] = await fn(q)
    return apiResponse(res, rows, { page: q.page, size: q.limit, totalItems: total })
}

router.get("/", validate({ query: schema.memberQuerySchema }), list(service.getAll))
router.get("/by-relation", validate({ query: schema.relationQuerySchema }), list(service.getByRelation))

router.post("/", validate({ body: schema.memberCreateSchema }), async (req, res) =>
    apiResponse(res, await service.create(res.locals.input.body), null, 201))

router.put("/:email", validate({ params: schema.emailParamsSchema, body: schema.memberUpsertSchema }), async (req, res) =>
    apiResponse(res, await service.upsert(res.locals.input.params.email, res.locals.input.body)))

router.post("/:id/tasks", validate({ params: idParamsSchema, body: schema.tasksCreateSchema }), async (req, res) =>
    apiResponse(res, await service.addTasks(res.locals.input.params.id, res.locals.input.body.tasks), null, 201))

router.delete("/:id/tasks", validate({ params: idParamsSchema, query: schema.taskDeleteQuerySchema }), async (req, res) =>
    apiResponse(res, await service.removeTasks(res.locals.input.params.id, res.locals.input.query.status)))

export default router
