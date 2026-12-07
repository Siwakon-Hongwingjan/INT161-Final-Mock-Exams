import express from "express"
import * as service from "../services/course-service.js"
import { validate } from "../middlewares/validate.js"
import { idParamsSchema } from "../schemas/common-schema.js"
import { cursorQuerySchema } from "../schemas/course-schema.js"

const router = express.Router()

// cursor pagination ไม่ใช้ apiResponse เพราะ envelope ต่างจาก offset pagination
router.get("/", validate({ query: cursorQuerySchema }), async (req, res) => {
    const { data, nextCursor } = await service.getEnrollments(res.locals.input.query)
    res.json({ success: true, data, nextCursor })
})

router.delete("/:id", validate({ params: idParamsSchema }), async (req, res) => {
    await service.drop(res.locals.input.params.id)
    res.status(204).end()
})

export default router
