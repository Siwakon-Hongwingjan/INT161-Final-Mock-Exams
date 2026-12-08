// 67130500001 - Practice Student
import "dotenv/config";
import express from "express";
import { errorHandler } from "./middlewares/error-handler.js";
import bookRoute from "./routes/book.route.js";

export const ID = "67130500001";
const app = express();
app.use(express.json());

app.set("json replacer", (key, value) =>
  typeof value === "bigint" ? value.toString() : value,
);

// TODO: GET /api/${ID}/student-info
app.get(`/api/${ID}/student-info`, (req, res) => {
  res.json({
    success: true,
    data: {
      studentId: "67130500001",
      name: "Practice Student",
      secretKey: "FX1-KEY",
      ip: req.query.ip,
      time: req.query.time,
    },
  });
});
// TODO: app.use(`/api/${ID}/...`, router)

app.use(`/api/${ID}/books`, bookRoute);

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, (err) => {
  if (err) return console.error(err.message);
  console.log(`Listening on http://localhost:${PORT}/api/${ID}`);
});
