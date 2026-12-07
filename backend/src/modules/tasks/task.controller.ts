import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from './task.schema';
import {
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
} from './task.service';

export async function createTaskController(req: Request, res: Response): Promise<Response> {
  const input = req.body as CreateTaskInput;
  const task = await createTask(req.user!.userId, input);
  return sendSuccess(res, { task }, 201);
}

export async function listTasksController(req: Request, res: Response): Promise<Response> {
  const query = req.query as unknown as ListTasksQuery;
  const result = await listTasks(req.user!.userId, query);
  return sendSuccess(res, { tasks: result.tasks }, 200, result.meta);
}

export async function getTaskByIdController(req: Request, res: Response): Promise<Response> {
  const taskId = req.params.id as string;
  const task = await getTaskById(taskId, req.user!.userId);
  return sendSuccess(res, { task }, 200);
}

export async function updateTaskController(req: Request, res: Response): Promise<Response> {
  const taskId = req.params.id as string;
  const input = req.body as UpdateTaskInput;
  const task = await updateTask(taskId, req.user!.userId, input);
  return sendSuccess(res, { task }, 200);
}

export async function deleteTaskController(req: Request, res: Response): Promise<Response> {
  const taskId = req.params.id as string;
  const deleted = await deleteTask(taskId, req.user!.userId);
  return sendSuccess(res, deleted, 200);
}