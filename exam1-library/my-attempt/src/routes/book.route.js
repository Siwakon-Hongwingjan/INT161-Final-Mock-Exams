import express from "express";
import * as service from "../services/book.service.js";
import { validate } from "../middlewares/validate.js";
import { apiResponse } from "./api-response.js";
import { idParamsSchema } from "../schemas/common-schema.js";
import {
  bookQuerySchema,
  bookCreateSchema,
  bookUpdateSchema,
} from "../schemas/book.schema.js";
import { authenticate, authorize } from "../middlewares/auth.js";

const router = express.Router();

router.get("/", validate({ query: bookQuerySchema }), async (req, res) => {
  const query = res.locals.input.query;
  const [rows, totalItems] = await service.getAll(query);
  return apiResponse(res, rows, {
    page: query.page,
    limit: query.limit,
    totalItems,
  });
});

router.get("/:id", validate({ params: idParamsSchema }), async (req, res) =>
  apiResponse(res, await service.getOne(res.locals.input.params.id)),
);

router.post(
  "/",
  authenticate,
  validate({ body: bookCreateSchema }),
  async (req, res) =>
    apiResponse(res, await service.create(res.locals.input.body), null, 201),
);

router.put(
  "/:id",
  authenticate,
  validate({ params: idParamsSchema, body: bookUpdateSchema }),
  async (req, res) =>
    apiResponse(
      res,
      await service.update(res.locals.input.params.id, res.locals.input.body),
    ),
);

router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  validate({ params: idParamsSchema }),
  async (req, res) => {
    await service.remove(res.locals.input.params.id);
    res.status(204).end();
  },
);
export default router;
