import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createProjectController,
  deleteProjectController,
  getProjectByIdController,
  listProjectsController,
  updateProjectController,
} from './project.controller';
import {
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdParamSchema,
  updateProjectSchema,
} from './project.schema';

const router = Router();

router.use(requireAuth);

router.get('/', validate({ query: listProjectsQuerySchema }), asyncHandler(listProjectsController));
router.post('/', validate({ body: createProjectSchema }), asyncHandler(createProjectController));
router.get(
  '/:id',
  validate({ params: projectIdParamSchema }),
  asyncHandler(getProjectByIdController)
);
router.patch(
  '/:id',
  validate({ params: projectIdParamSchema, body: updateProjectSchema }),
  asyncHandler(updateProjectController)
);
router.delete(
  '/:id',
  validate({ params: projectIdParamSchema }),
  asyncHandler(deleteProjectController)
);

export default router;