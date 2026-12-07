export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    message: string,
    code = 'INTERNAL_ERROR',
    details?: unknown,
    isOperational = true
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  public static badRequest(message: string, details?: unknown, code = 'BAD_REQUEST'): ApiError {
    return new ApiError(400, message, code, details);
  }

  public static unauthorized(message = 'Authentication required', code = 'UNAUTHORIZED'): ApiError {
    return new ApiError(401, message, code);
  }

  public static forbidden(message = 'Access denied', code = 'FORBIDDEN'): ApiError {
    return new ApiError(403, message, code);
  }

  public static notFound(message = 'Resource not found', code = 'NOT_FOUND'): ApiError {
    return new ApiError(404, message, code);
  }

  public static conflict(message: string, code = 'CONFLICT', details?: unknown): ApiError {
    return new ApiError(409, message, code, details);
  }
}