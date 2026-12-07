// src/middleware/validate.js
import {z} from 'zod';

export function validate(locations) {
    const schema = z.object(locations);

    return async (req, res, next) => {
        const result = await schema.safeParseAsync({
            body: req.body,
            params: req.params,
            query: req.query,
        });

        if (!result.success) {
            return res.status(400).json({
                success: false,
                code: 'VALIDATION_FAILED',
                errors: result.error.issues.map(issue => ({
                    field: issue.path.join('.'),
                    message: issue.message,
                })),
            });
        }

        res.locals.input = result.data;
        console.log(res.locals.input);
        next();
    };
}

export function requireJson(req, res, next) {
    if (!req.is('application/json')) {
        return res.status(415).json({
            error: {code: 'UNSUPPORTED_MEDIA_TYPE'},
        });
    }

    next();
}