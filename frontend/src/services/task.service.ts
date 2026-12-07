import { apiClient } from '@/lib/api';
import {
  ApiSuccessResponse,
  PaginationMeta,
  TaskFilters,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '@/types';

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  projectId: string;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  projectId?: string;
}

export const taskService = {
  async list(filters?: TaskFilters): Promise<{ tasks: TaskItem[]; meta?: PaginationMeta }> {
    const cleanedParams: Record<string, string | number> = {};
    if (filters?.search) cleanedParams.search = filters.search;
    if (filters?.status) cleanedParams.status = filters.status;
    if (filters?.priority) cleanedParams.priority = filters.priority;
    if (filters?.projectId) cleanedParams.projectId = filters.projectId;
    if (filters?.dueBefore) cleanedParams.dueBefore = filters.dueBefore;
    if (filters?.dueAfter) cleanedParams.dueAfter = filters.dueAfter;
    if (filters?.page) cleanedParams.page = filters.page;
    if (filters?.limit) cleanedParams.limit = filters.limit;

    const { data } = await apiClient.get<ApiSuccessResponse<{ tasks: TaskItem[] }>>('/tasks', {
      params: cleanedParams,
    });
    return { tasks: data.data.tasks, meta: data.meta };
  },

  async getById(id: string): Promise<TaskItem> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ task: TaskItem }>>(`/tasks/${id}`);
    return data.data.task;
  },

  async create(payload: CreateTaskPayload): Promise<TaskItem> {
    const { data } = await apiClient.post<ApiSuccessResponse<{ task: TaskItem }>>(
      '/tasks',
      payload
    );
    return data.data.task;
  },

  async update(id: string, payload: UpdateTaskPayload): Promise<TaskItem> {
    const { data } = await apiClient.patch<ApiSuccessResponse<{ task: TaskItem }>>(
      `/tasks/${id}`,
      payload
    );
    return data.data.task;
  },

  async remove(id: string): Promise<{ deletedId: string }> {
    const { data } = await apiClient.delete<ApiSuccessResponse<{ deletedId: string }>>(
      `/tasks/${id}`
    );
    return data.data;
  },
};