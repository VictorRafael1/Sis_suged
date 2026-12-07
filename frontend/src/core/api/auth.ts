// CHAMADAS DE LOGIN AO SERVIDOR: entrar, trocar senha e renovar a sessão.
//
import api from './client';
import { User } from '../types';

export const login = (email: string, password: string) =>
  api.post<{ token: string; user: User }>('/auth/login', { email, password });

export const changePassword = (newPassword: string) =>
  api.post<{ token: string; user: User }>('/auth/change-password', { newPassword });

export const refreshSession = () =>
  api.post<{ token: string; user: User }>('/auth/refresh');
