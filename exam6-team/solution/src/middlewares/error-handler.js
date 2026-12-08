// middleware/errorHandler.js

import httpStatus from "http-status";
// Error.stackTraceLimit = 1 // ตัด stack trace เหลือ บรรทัดเดียว
export class AppError extends Error {
    constructor(statusCode, message, errorCode) {  // errorCode: สำหรับ code ธุรกิจ เช่น COURSE_FULL
        super(message);
        this.statusCode = statusCode;
        this.errorCode = errorCode ?? httpStatus[statusCode]
            .toUpperCase().replaceAll(' ', '_');
        Error.captureStackTrace(this, this.constructor);
    }
}

export const errorHandler = (err, req, res, next) => {
    console.log(err);
    const mapped = {
        P2002: [409, 'UNIQUE_CONFLICT'],
        P2003: [409, 'RELATION_CONFLICT'],
        P2025: [404, 'NOT_FOUND'],
    }[err.code];

    if (mapped) {
        err.statusCode = mapped[0]
        err.errorCode = mapped[1]
        err.message = err.message.trim().split('\n').pop().trim()
        // trim() ตัดช่องว่างและบรรทัดว่างหัวท้าย
        // split('\n') แยกเป็นบรรทัด
        // pop() เลือกบรรทัดสุดท้าย
        // trim() ตัดช่องว่างของบรรทัดที่เลือก
    }
    const statusCode = err.statusCode || 500;
    let errorCode = err.errorCode || 'INTERNAL_SERVER_ERROR';
    let message = err.message || 'An unexpected error occurred';

    res.status(statusCode).json({
        success: false,
        error: {
            code: errorCode,
            message: message
        },
        timestamp: new Date().toISOString()
    });
};