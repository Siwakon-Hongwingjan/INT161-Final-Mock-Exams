import express from "express";
import { apiResponse } from "./routes/api-response.js";
import movieRouter from "./routes/movie-route.js";
import genreRouter from "./routes/genre-router.js";
import { errorHandler } from "./middlewares/error-handler.js";
const STUDENT_ID = 6812346789;

const app = express();
app.use(express.json());

app.set("json replacer", (key, value) =>
  typeof value === "bigint" ? value.toString() : value,
);

app.get(`/api/${STUDENT_ID}/student-info`, (req, res) =>
  apiResponse(res, {
    studentId: String(STUDENT_ID),
    name: "Practice Student",
    secretKey: "FX2-KEY",
    ip: req.query.ip,
    time: req.query.time,
  }),
);

// appForId.use("/api/???",yourRoute)

app.use(`/api/${STUDENT_ID}/movies`, movieRouter);
app.use(`/api/${STUDENT_ID}/genres`, genreRouter);

app.use(errorHandler);

app.listen(3000, () => {
  console.log(`Final Exam API for ${STUDENT_ID} listening on port 3000`);
  console.log("Server is already in use. ...");
  console.log("----------------------------------------------");
});
