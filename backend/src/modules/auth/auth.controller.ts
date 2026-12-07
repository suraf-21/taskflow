import { CookieOptions, Request, Response } from 'express';
import { env } from '../../config/env';
import { sendSuccess } from '../../utils/response';
import { findUserById } from '../users/user.service';
import { LoginInput, RegisterInput } from './auth.schema';
import { loginUser, registerUser } from './auth.service';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getAuthCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    maxAge: SEVEN_DAYS_MS,
    path: '/',
  };
}

export async function registerController(req: Request, res: Response): Promise<Response> {
  const input = req.body as RegisterInput;
  const { user, token } = await registerUser(input);

  res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
  return sendSuccess(res, { user }, 201);
}

export async function loginController(req: Request, res: Response): Promise<Response> {
  const input = req.body as LoginInput;
  const { user, token } = await loginUser(input);

  res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
  return sendSuccess(res, { user }, 200);
}

export async function logoutController(_req: Request, res: Response): Promise<Response> {
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  });

  return sendSuccess(res, { message: 'Logged out successfully' }, 200);
}

export async function meController(req: Request, res: Response): Promise<Response> {
  const user = await findUserById(req.user!.userId);
  return sendSuccess(res, { user }, 200);
}