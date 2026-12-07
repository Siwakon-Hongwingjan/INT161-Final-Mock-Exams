// 6812346789 - Practice Student
import 'dotenv/config'
import express from 'express'
import { errorHandler } from "./middlewares/error-handler.js";
import { apiResponse } from "./routes/api-response.js";
import courseRoute from "./routes/course-route.js";
import enrollmentRoute from "./routes/enrollment-route.js";

export const ID = "6812346789"
const app = express()
app.use(express.json())
app.set("json replacer", (key, value) => typeof value === "bigint" ? value.toString() : value)

app.get(`/api/${ID}/student-info`, (req, res) => apiResponse(res, {
    studentId: ID, name: "Practice Student", secretKey: "FX4-KEY",
    ip: req.query.ip, time: req.query.time,
}))
app.use(`/api/${ID}/courses`, courseRoute)
app.use(`/api/${ID}/enrollments`, enrollmentRoute)

app.use(errorHandler);

const PORT = process.env.PORT || 3000
app.listen(PORT, (err) => err ? console.error(err.message) : console.log(`Listening on http://localhost:${PORT}/api/${ID}`))
