import express from "express"
import * as service from "../services/product-service.js"
import { validate } from "../middlewares/validate.js"
import { apiResponse } from "./api-response.js"
import { idParamsSchema } from "../schemas/common-schema.js"
import { productQuerySchema, productCreateSchema } from "../schemas/shop-schema.js"

const router = express.Router()

router.get("/", validate({ query: productQuerySchema }), async (req, res) => {
    const q = res.locals.input.query
    const [rows, total] = await service.getAll(q)
    return apiResponse(res, rows, { page: q.page, size: q.limit, totalItems: total })
})

router.post("/", validate({ body: productCreateSchema }), async (req, res) =>
    apiResponse(res, await service.create(res.locals.input.body), null, 201))

router.delete("/:id", validate({ params: idParamsSchema }), async (req, res) => {
    await service.remove(res.locals.input.params.id)
    res.status(204).end()
})

export default router
