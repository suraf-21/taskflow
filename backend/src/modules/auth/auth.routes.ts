import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  loginController,
  logoutController,
  meController,
  registerController,
} from './auth.controller';
import { loginSchema, registerSchema } from './auth.schema';

const router = Router();

router.post('/register', validate({ body: registerSchema }), asyncHandler(registerController));
router.post('/login', validate({ body: loginSchema }), asyncHandler(loginController));
router.post('/logout', asyncHandler(logoutController));
router.get('/me', requireAuth, asyncHandler(meController));

export default router;