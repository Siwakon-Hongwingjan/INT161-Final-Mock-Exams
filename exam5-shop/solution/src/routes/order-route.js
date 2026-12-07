import express from "express"
import * as service from "../services/order-service.js"
import { validate } from "../middlewares/validate.js"
import { apiResponse } from "./api-response.js"
import { idParamsSchema } from "../schemas/common-schema.js"
import { orderCreateSchema, orderQuerySchema, orderStatusSchema } from "../schemas/shop-schema.js"

const router = express.Router()

router.post("/", validate({ body: orderCreateSchema }), async (req, res) =>
    apiResponse(res, await service.create(res.locals.input.body), null, 201))

router.get("/", validate({ query: orderQuerySchema }), async (req, res) => {
    const q = res.locals.input.query
    const [rows, total] = await service.getAll(q)
    return apiResponse(res, rows, { page: q.page, size: q.limit, totalItems: total })
})

router.get("/:id", validate({ params: idParamsSchema }), async (req, res) =>
    apiResponse(res, await service.getOne(res.locals.input.params.id)))

router.patch("/:id/status", validate({ params: idParamsSchema, body: orderStatusSchema }), async (req, res) =>
    apiResponse(res, await service.changeStatus(res.locals.input.params.id, res.locals.input.body.status)))

export default router
