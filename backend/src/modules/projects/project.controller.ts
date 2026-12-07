import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import {
  CreateProjectInput,
  ListProjectsQuery,
  UpdateProjectInput,
} from './project.schema';
import {
  createProject,
  deleteProject,
  getProjectById,
  listProjects,
  updateProject,
} from './project.service';

export async function createProjectController(req: Request, res: Response): Promise<Response> {
  const input = req.body as CreateProjectInput;
  const project = await createProject(req.user!.userId, input);
  return sendSuccess(res, { project }, 201);
}

export async function listProjectsController(req: Request, res: Response): Promise<Response> {
  const query = req.query as unknown as ListProjectsQuery;
  const result = await listProjects(req.user!.userId, query);
  return sendSuccess(res, { projects: result.projects }, 200, result.meta);
}

export async function getProjectByIdController(req: Request, res: Response): Promise<Response> {
  const projectId = req.params.id as string;
  const project = await getProjectById(projectId, req.user!.userId);
  return sendSuccess(res, { project }, 200);
}

export async function updateProjectController(req: Request, res: Response): Promise<Response> {
  const projectId = req.params.id as string;
  const input = req.body as UpdateProjectInput;
  const project = await updateProject(projectId, req.user!.userId, input);
  return sendSuccess(res, { project }, 200);
}

export async function deleteProjectController(req: Request, res: Response): Promise<Response> {
  const projectId = req.params.id as string;
  const deleted = await deleteProject(projectId, req.user!.userId);
  return sendSuccess(res, deleted, 200);
}