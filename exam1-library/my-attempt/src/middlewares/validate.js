// src/middleware/validate.js
import { z } from "zod";

export function validate(locations) {
  const schema = z.object(locations);

  return async (req, res, next) => {
    const result = await schema.safeParseAsync({
      body: req.body,
      params: req.params,
      query: req.query,
    });

    if (!result.success) {
      return res.status(422).json({
        success: false,
        error: {
          code: "VALIDATION_FAILED",
          message: "Invalid request",
          issues: result.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
      });
    }

    res.locals.input = result.data;
    console.log(res.locals.input);
    next();
  };
}

export function requireJson(req, res, next) {
  if (!req.is("application/json")) {
    return res.status(415).json({
      error: { code: "UNSUPPORTED_MEDIA_TYPE" },
    });
  }

  next();
}
