import express from "express";
import { errorHandler } from "./middlewares/error-handler.js";
import { apiResponse } from "./routes/api-response.js";
import bookRouter from "./routes/book-router.js";
const STUDENT_ID = 6812346789;

const app = express();
app.use(express.json());

app.set("json replacer", (key, value) =>
  typeof value === "bigint" ? value.toString() : value,
);

app.get(`/api/${STUDENT_ID}/student-info`, (req, res) =>
  apiResponse(res, {
    studentId: `${STUDENT_ID}`,
    name: "Practice Student",
    secretKey: "FX1-KEY",
    ip: req.query.ip,
    time: req.query.time,
  }),
);

// appForId.use("/api/???",yourRoute)
app.use(`/api/${STUDENT_ID}/books`, bookRouter);

app.use(errorHandler);

app.listen(3000, () => {
  console.log(`Final Exam API for ${STUDENT_ID} listening on port 3000`);
  console.log("Server is already in use. ...");
  console.log("----------------------------------------------");
});
