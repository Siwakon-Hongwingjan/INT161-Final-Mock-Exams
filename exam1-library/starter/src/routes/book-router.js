import express from "express";
import * as service from "../services/ิbook-service.js";
import { apiResponse } from "./api-response.js";
import {
  bookQuerySchema,
  bookCreateSchema,
  bookUpdateSchema,
} from "../schemas/book-schema.js";
import { validate } from "../middlewares/validate.js";
import { idParamsSchema } from "../schemas/common-schema.js";
import { id } from "zod/v4/locales";
import { authenticate, authorize } from "../middlewares/auth.js";

const router = express.Router();

router.get("/", validate({ query: bookQuerySchema }), async (req, res) => {
  const query = res.locals.input.query;
  const [rows, total] = await service.getAllObjects(query);
  return apiResponse(res, rows, {
    page: query.page,
    size: query.limit,
    totalItems: total,
  });
});

router.get("/:id", validate({ params: idParamsSchema }), async (req, res) => {
  return apiResponse(res, await service.getObject(res.locals.input.params.id));
});

router.post(
  "/",
  authenticate,
  validate({ body: bookCreateSchema }),
  async (req, res) => {
    return apiResponse(
      res,
      await service.createObject(res.locals.input.body),
      null,
      201,
    );
  },
);

router.put(
  "/:id",
  authenticate,
  validate({ params: idParamsSchema, body: bookUpdateSchema }),
  async (req, res) => {
    return apiResponse(
      res,
      await service.updateObject(
        res.locals.input.params.id,
        res.locals.input.body,
      ),
    );
  },
);

router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  validate({ params: idParamsSchema }),
  async (req, res) => {
    await service.removeObject(res.locals.input.params.id);
    res.status(204).end();
  },
);

export default router;
