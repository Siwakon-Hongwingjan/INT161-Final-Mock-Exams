import express from "express"
import * as service from "../services/team-service.js"
import { validate } from "../middlewares/validate.js"
import { apiResponse } from "./api-response.js"
import { salaryQuerySchema } from "../schemas/team-schema.js"

const router = express.Router()

router.get("/salary", validate({ query: salaryQuerySchema }), async (req, res) =>
    apiResponse(res, await service.salaryStats(res.locals.input.query)))

router.get("/tasks", async (req, res) => apiResponse(res, await service.taskStats()))

export default router
