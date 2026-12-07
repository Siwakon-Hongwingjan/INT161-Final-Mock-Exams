import express from "express";
import * as service from "../services/movie-service.js";
import { validate } from "../middlewares/validate.js";
import { apiResponse } from "./api-response.js";
import { idParamsSchema } from "../schemas/common-schema.js";
import { genreMoviesQuerySchema } from "../schemas/movie-schema.js";

const router = express.Router();

router.get(
  "/:id/movies",
  validate({ params: idParamsSchema, query: genreMoviesQuerySchema }),
  async (req, res) => {
    const q = res.locals.input.query;
    const [rows, total] = await service.getByGenre(
      res.locals.input.params.id,
      q,
    );
    return apiResponse(res, rows, {
      page: q.page,
      size: q.limit,
      totalItems: total,
    });
  },
);

export default router;
