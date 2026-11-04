import { api } from './api';
import { User, SystemHealth } from '../types';

export interface LoginResponse {
  success: boolean;
  message: string;
  token?: string;
  user: User;
}

export const authService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', { email, password });
    if (response.data.token) {
      localStorage.setItem('veltrix_token', response.data.token);
    }
    if (response.data.user) {
      localStorage.setItem('veltrix_user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  getMe: async (): Promise<{ success: boolean; user: User }> => {
    const response = await api.get<{ success: boolean; user: User }>('/auth/me');
    return response.data;
  },

  logout: async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('veltrix_token');
      localStorage.removeItem('veltrix_user');
    }
  },

  checkHealth: async (): Promise<SystemHealth> => {
    const response = await api.get<SystemHealth>('/health');
    return response.data;
  },
};
