import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { JwtPayload, verifyAuthToken } from '../modules/auth/auth.service';
import { ApiError } from '../utils/ApiError';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const cookieToken = req.cookies?.[env.COOKIE_NAME];
  const authHeader = req.headers.authorization;

  let token: string | undefined;

  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    token = cookieToken;
  } else if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }

  if (!token) {
    next(ApiError.unauthorized('Authentication required', 'AUTHENTICATION_REQUIRED'));
    return;
  }

  try {
    req.user = verifyAuthToken(token);
    next();
  } catch (error) {
    next(error);
  }
}