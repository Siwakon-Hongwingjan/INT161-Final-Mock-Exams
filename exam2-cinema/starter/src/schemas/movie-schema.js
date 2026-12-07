// src/schemas/sample-zod-schema.js
import { int, z } from "zod";
import {
  idSchema,
  text,
  priceSchema,
  dateSchema,
  paginationFields,
  nonEmptyPatch,
  booleanQuery,
  capitalText,
} from "./common-schema.js";

export const AGE_RATINGS = ["G", "PG", "PG-13", "R"];
const year = z.number().int().min(1900).max(2100);
const queryYear = z.coerce.number().int().min(1900).max(2100);

export const movieQuerySchema = z
  .strictObject({
    ...paginationFields,
    genreId: z.coerce.number().int().min(1).optional(),
    minYear: queryYear.optional(),
    maxYear: queryYear.optional(),
    ageRating: z
      .string()
      .transform((s) => s.split(",").map((x) => x.trim()))
      .pipe(z.array(z.enum(AGE_RATINGS)).min(1))
      .optional(),
    sortBy: z.enum(["id", "title", "releaseYear", "rating"]).default("id"),
    order: z.enum(["asc", "desc"]).default("asc"),
  })
  .refine(
    (q) =>
      q.minYear === undefined ||
      q.maxYear === undefined ||
      q.minYear <= q.maxYear,
    { path: ["minYear"], message: "minYear must be <= maxYear" },
  );

export const genreMoviesQuerySchema = z.strictObject(paginationFields);

export const movieCreateSchema = z.strictObject({
  title: text(150),
  genreId: z.number().int().min(1),
  releaseYear: year,
  durationMin: z.number().int().min(1).max(600),
  rating: z.number().min(0).max(10),
  ageRating: z.enum(AGE_RATINGS).optional(),
});

export const movieUpdateSchema = nonEmptyPatch(movieCreateSchema);
