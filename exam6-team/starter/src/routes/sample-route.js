import express from "express"

const router = express.Router()
import {apiResponse} from "./api-response.js";

router.get("/", async (req, res) => {
    return apiResponse(res, objects, paginated)
})

router.get("/:id", async (req, res) => {
    return apiResponse(res, object);
})

router.post("/", async (req, res) => {
    return apiResponse(res, insertedObject, null, 201);
})

router.put("/:id", async (req, res) => {
})

router.delete("/:id",async (req, res) => {

})

export default router