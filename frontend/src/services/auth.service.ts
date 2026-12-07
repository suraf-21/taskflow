import { apiClient } from '@/lib/api';
import { ApiSuccessResponse, User } from '@/types';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const authService = {
  async register(payload: RegisterPayload): Promise<User> {
    const { data } = await apiClient.post<ApiSuccessResponse<{ user: User }>>(
      '/auth/register',
      payload
    );
    return data.data.user;
  },

  async login(payload: LoginPayload): Promise<User> {
    const { data } = await apiClient.post<ApiSuccessResponse<{ user: User }>>(
      '/auth/login',
      payload
    );
    return data.data.user;
  },

  async logout(): Promise<void> {
    await apiClient.post<ApiSuccessResponse<{ message: string }>>('/auth/logout');
  },

  async getMe(): Promise<User> {
    const { data } = await apiClient.get<ApiSuccessResponse<{ user: User }>>('/auth/me');
    return data.data.user;
  },
};