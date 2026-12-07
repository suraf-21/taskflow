import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { getCurrentUserController } from './user.controller';

const router = Router();

router.get('/me', requireAuth, asyncHandler(getCurrentUserController));

export default router;