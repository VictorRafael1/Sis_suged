// CHAMADAS AO SERVIDOR PARA USUÁRIOS (usadas na tela "Usuários", só MASTER)
// listar, criar, editar, excluir e redefinir senha.
//
import api from './client';
import { UserRecord, Role, UserPermissions } from '../types';

export const getUsers = () => api.get<UserRecord[]>('/users');

export const createUser = (data: {
  name:        string;
  email:       string;
  password:    string;
  role:        Role;
  permissions: UserPermissions;
}) => api.post<UserRecord>('/users', data);

export const updateUser = (
  id: string,
  data: { name: string; email: string; role: Role; permissions: UserPermissions; password?: string }
) => api.put<UserRecord>(`/users/${id}`, data);

export const deleteUser = (id: string) => api.delete(`/users/${id}`);

export const resetUserPassword = (id: string, data: { mode: 'manual'; password: string } | { mode: 'random' }) =>
  api.post<{ user: UserRecord; generatedPassword?: string }>(`/users/${id}/reset-password`, data);
