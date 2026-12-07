import express from "express"
import * as service from "../services/hotel-service.js"
import { validate } from "../middlewares/validate.js"
import { apiResponse } from "./api-response.js"
import { bigIdParams, roomQuerySchema, availabilityQuerySchema } from "../schemas/hotel-schema.js"

const router = express.Router()

router.get("/", validate({ query: roomQuerySchema }), async (req, res) => {
    const q = res.locals.input.query
    const [rows, total] = await service.getRooms(q)
    return apiResponse(res, rows, { page: q.page, size: q.limit, totalItems: total })
})

router.get("/:id", validate({ params: bigIdParams }), async (req, res) =>
    apiResponse(res, await service.getRoom(res.locals.input.params.id)))

router.get("/:id/availability", validate({ params: bigIdParams, query: availabilityQuerySchema }), async (req, res) =>
    apiResponse(res, await service.availability(res.locals.input.params.id, res.locals.input.query)))

export default router
