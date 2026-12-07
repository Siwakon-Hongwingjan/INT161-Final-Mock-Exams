// 6812346789 - Practice Student
import 'dotenv/config'
import express from 'express'
import { errorHandler } from "./middlewares/error-handler.js";
import { apiResponse } from "./routes/api-response.js";
import roomRoute from "./routes/room-route.js";
import bookingRoute from "./routes/booking-route.js";

export const ID = "6812346789"
const app = express()
app.use(express.json())

// BigInt -> string (JSON.stringify ทำ BigInt เองไม่ได้)
app.set("json replacer", (key, value) => typeof value === "bigint" ? value.toString() : value)

app.get(`/api/${ID}/student-info`, (req, res) => apiResponse(res, {
    studentId: ID, name: "Practice Student", secretKey: "FX3-KEY",
    ip: req.query.ip, time: req.query.time,
}))
app.use(`/api/${ID}/rooms`, roomRoute)
app.use(`/api/${ID}/bookings`, bookingRoute)

app.use(errorHandler);

const PORT = process.env.PORT || 3000
app.listen(PORT, (err) => err ? console.error(err.message) : console.log(`Listening on http://localhost:${PORT}/api/${ID}`))
