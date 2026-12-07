import express from "express";
import * as service from "../services/movie-service.js";
import { validate } from "../middlewares/validate.js";
import {
  movieCreateSchema,
  movieQuerySchema,
  movieUpdateSchema,
} from "../schemas/movie-schema.js";

const router = express.Router();
import { apiResponse } from "./api-response.js";
import { idParamsSchema } from "../schemas/common-schema.js";

router.get("/", validate({ query: movieQuerySchema }), async (req, res) => {
  const q = res.locals.input.query;
  const [rows, total] = await service.getAllObjects(q);
  return apiResponse(res, rows, {
    page: q.page,
    size: q.limit,
    totalItems: total,
  });
});

router.get("/:id", validate({ params: idParamsSchema }), async (req, res) => {
  return apiResponse(res, await service.getObject(res.locals.input.params.id));
});

router.post("/", validate({ body: movieCreateSchema }), async (req, res) => {
  return apiResponse(
    res,
    await service.create(res.locals.input.body),
    null,
    201,
  );
});

router.patch(
  "/:id",
  validate({ params: idParamsSchema, body: movieUpdateSchema }),
  async (req, res) => {
    apiResponse(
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
  validate({ params: idParamsSchema }),
  async (req, res) => {
    await service.removeObject(res.locals.input.params.id);
    res.status(204).end();
  },
);

export default router;
