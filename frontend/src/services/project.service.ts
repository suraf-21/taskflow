import { apiClient } from '@/lib/api';
import { ApiSuccessResponse, PaginationMeta, ProjectDetail, ProjectSummary } from '@/types';

export interface CreateProjectPayload {
  name: string;
  description?: string | null;
  color?: string | null;
}

export interface UpdateProjectPayload {
  name?: string;
  description?: string | null;
  color?: string | null;
}

export const projectService = {
  async list(params?: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ projects: ProjectSummary[]; meta?: PaginationMeta }> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ projects: ProjectSummary[] }>>(
      '/projects',
      { params }
    );
    return { projects: data.data.projects, meta: data.meta };
  },

  async getById(id: string): Promise<ProjectDetail> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ project: ProjectDetail }>>(
      `/projects/${id}`
    );
    return data.data.project;
  },

  async create(payload: CreateProjectPayload): Promise<ProjectSummary> {
    const { data } = await apiClient.post<ApiSuccessResponse<{ project: ProjectSummary }>>(
      '/projects',
      payload
    );
    return data.data.project;
  },

  async update(id: string, payload: UpdateProjectPayload): Promise<ProjectSummary> {
    const { data } = await apiClient.patch<ApiSuccessResponse<{ project: ProjectSummary }>>(
      `/projects/${id}`,
      payload
    );
    return data.data.project;
  },

  async remove(id: string): Promise<{ deletedId: string }> {
    const { data } = await apiClient.delete<ApiSuccessResponse<{ deletedId: string }>>(
      `/projects/${id}`
    );
    return data.data;
  },
};