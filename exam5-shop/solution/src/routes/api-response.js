import httpStatus from "http-status";

export async function apiResponse(
    res, data, pagination = null, status = httpStatus.OK) {
    return await (pagination ?
            paginate(res, data, pagination, status.valueOf())
            : success(res, data, status.valueOf())
    )
}

/**
 * ส่ง Success Response ทั่วไป
 */
async function success(res, data, statusCode) {
    return res.status(statusCode).json({
        success: true,
        data: data,
        // timestamp: new Date().toISOString(),
    });
}

/**
 * ส่ง Success Response สำหรับข้อมูลแบบ Paginated
 */
async function paginate(res, data, pagination, statusCode) {
    //console.log('data:',data);
    const {size, page, totalItems} = pagination
    const totalPages = Math.ceil(totalItems / size)
    return res.status(statusCode).json({
        success: true,
        data,
        pagination: {
            page: page,
            size: size,
            total: totalItems,
            totalPages: totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1
        },
        timestamp: new Date().toISOString()
    });
}
