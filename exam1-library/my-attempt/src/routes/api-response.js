import httpStatus from "http-status";

export async function apiResponse(
  res,
  data,
  pagination = null,
  status = httpStatus.OK,
) {
  return await (pagination
    ? paginate(res, data, pagination, status.valueOf())
    : success(res, data, status.valueOf()));
}

/**
 * ส่ง Success Response ทั่วไป
 */
async function success(res, data, statusCode) {
  return res.status(statusCode).json({
    success: true,
    data: data,
  });
}

/**
 * ส่ง Success Response สำหรับข้อมูลแบบ Paginated
 */
async function paginate(res, data, pagination, statusCode) {
  //console.log('data:',data);
  const { limit, page, totalItems } = pagination;
  return res.status(statusCode).json({
    success: true,
    data,
    pagination: {
      total: totalItems,
      page: page,
      limit: limit,
      totalPages: Math.ceil(totalItems / limit),
      hasNextPage: page * limit < totalItems,
      hasPrevPage: page > 1,
    },
  });
}
