import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { findUserById } from './user.service';

export async function getCurrentUserController(req: Request, res: Response): Promise<Response> {
  const user = await findUserById(req.user!.userId);
  return sendSuccess(res, { user });
}