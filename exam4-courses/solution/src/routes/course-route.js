import express from "express"
import * as service from "../services/course-service.js"
import { validate } from "../middlewares/validate.js"
import { apiResponse } from "./api-response.js"
import { idParamsSchema } from "../schemas/common-schema.js"
import { courseQuerySchema, courseCreateSchema, enrollSchema } from "../schemas/course-schema.js"

const router = express.Router()

router.get("/", validate({ query: courseQuerySchema }), async (req, res) => {
    const q = res.locals.input.query
    const [rows, total] = await service.getAll(q)
    return apiResponse(res, rows, { page: q.page, size: q.limit, totalItems: total })
})

router.get("/:id", validate({ params: idParamsSchema }), async (req, res) =>
    apiResponse(res, await service.getOne(res.locals.input.params.id)))

router.post("/", validate({ body: courseCreateSchema }), async (req, res) =>
    apiResponse(res, await service.create(res.locals.input.body), null, 201))

router.post("/:id/enrollments", validate({ params: idParamsSchema, body: enrollSchema }), async (req, res) =>
    apiResponse(res, await service.enroll(res.locals.input.params.id, res.locals.input.body), null, 201))

export default router
