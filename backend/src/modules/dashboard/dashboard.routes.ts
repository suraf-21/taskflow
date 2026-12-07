import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  dashboardLimitQuerySchema,
  getDashboardStatsController,
  getRecentProjectsController,
  getUpcomingTasksController,
} from './dashboard.controller';

const router = Router();

router.use(requireAuth);

router.get('/stats', asyncHandler(getDashboardStatsController));
router.get(
  '/recent-projects',
  validate({ query: dashboardLimitQuerySchema }),
  asyncHandler(getRecentProjectsController)
);
router.get(
  '/upcoming-tasks',
  validate({ query: dashboardLimitQuerySchema }),
  asyncHandler(getUpcomingTasksController)
);

export default router;