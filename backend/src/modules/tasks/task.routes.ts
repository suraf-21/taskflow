import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createTaskController,
  deleteTaskController,
  getTaskByIdController,
  listTasksController,
  updateTaskController,
} from './task.controller';
import {
  createTaskSchema,
  listTasksQuerySchema,
  taskIdParamSchema,
  updateTaskSchema,
} from './task.schema';

const router = Router();

router.use(requireAuth);

router.get('/', validate({ query: listTasksQuerySchema }), asyncHandler(listTasksController));
router.post('/', validate({ body: createTaskSchema }), asyncHandler(createTaskController));
router.get('/:id', validate({ params: taskIdParamSchema }), asyncHandler(getTaskByIdController));
router.patch(
  '/:id',
  validate({ params: taskIdParamSchema, body: updateTaskSchema }),
  asyncHandler(updateTaskController)
);
router.delete('/:id', validate({ params: taskIdParamSchema }), asyncHandler(deleteTaskController));

export default router;