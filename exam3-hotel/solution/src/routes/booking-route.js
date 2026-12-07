import express from "express"
import * as service from "../services/hotel-service.js"
import { validate } from "../middlewares/validate.js"
import { apiResponse } from "./api-response.js"
import { bigIdParams, bookingCreateSchema, bookingQuerySchema } from "../schemas/hotel-schema.js"

const router = express.Router()
router.post("/", validate({ body: bookingCreateSchema }), async (req, res) =>
    apiResponse(res, await service.createBooking(res.locals.input.body), null, 201))

router.get("/", validate({ query: bookingQuerySchema }), async (req, res) => {
    const q = res.locals.input.query
    const [rows, total] = await service.getBookings(q)
    return apiResponse(res, rows, { page: q.page, size: q.limit, totalItems: total })
})

router.patch("/:id/cancel", validate({ params: bigIdParams }), async (req, res) =>
    apiResponse(res, await service.cancelBooking(res.locals.input.params.id)))

export default router
