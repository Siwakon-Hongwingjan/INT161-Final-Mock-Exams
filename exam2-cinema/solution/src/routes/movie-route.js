import express from "express"
import * as service from "../services/movie-service.js"
import { validate } from "../middlewares/validate.js"
import { apiResponse } from "./api-response.js"
import { idParamsSchema } from "../schemas/common-schema.js"
import { movieQuerySchema, movieCreateSchema, movieUpdateSchema } from "../schemas/movie-schema.js"

const router = express.Router()

router.get("/", validate({ query: movieQuerySchema }), async (req, res) => {
    const q = res.locals.input.query
    const [rows, total] = await service.getAll(q)
    return apiResponse(res, rows, { page: q.page, size: q.limit, totalItems: total })
})

router.get("/:id", validate({ params: idParamsSchema }), async (req, res) =>
    apiResponse(res, await service.getOne(res.locals.input.params.id)))

router.post("/", validate({ body: movieCreateSchema }), async (req, res) =>
    apiResponse(res, await service.create(res.locals.input.body), null, 201))

router.patch("/:id", validate({ params: idParamsSchema, body: movieUpdateSchema }), async (req, res) =>
    apiResponse(res, await service.update(res.locals.input.params.id, res.locals.input.body)))

router.delete("/:id", validate({ params: idParamsSchema }), async (req, res) => {
    await service.remove(res.locals.input.params.id)
    res.status(204).end()
})

export default router
