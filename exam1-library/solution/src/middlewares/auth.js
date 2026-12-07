import 'dotenv/config';
import { jwtVerify } from 'jose';
import { AppError } from './error-handler.js';

const secret = new TextEncoder().encode(process.env.JWT_SECRET);
const issuer = process.env.JWT_ISSUER;
const audience = process.env.JWT_AUDIENCE;

const unauthorized = (res, message) => {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message } });
};

export async function authenticate(req, res, next) {
    const header = req.get('Authorization');
    if (!header) return unauthorized(res, 'Authorization header is required');

    const parts = header.trim().split(' ').filter(p => p !== '');
    if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
        return unauthorized(res, 'Use Authorization: Bearer <access_token>');
    }
    try {
        const { payload } = await jwtVerify(parts[1], secret, {
            issuer, audience, algorithms: ['HS256'], requiredClaims: ['sub', 'exp', 'iat'],
        });
        if (payload.typ !== 'Bearer') return unauthorized(res, 'An access token is required');
        req.user = payload;      // เก็บหลังตรวจผ่านเท่านั้น
    } catch {
        return unauthorized(res, 'Invalid or expired access token');
    }
    next();
}

export const rolesOf = user => user?.realm_access?.roles ?? [];

// authorize('admin', 'staff') -> มีอย่างน้อย 1 role ก็ผ่าน
export function authorize(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) return unauthorized(res, 'Authentication is required');
        if (!allowedRoles.some(r => rolesOf(req.user).includes(r))) {
            return next(new AppError(403, 'You do not have permission'));
        }
        next();
    };
}
