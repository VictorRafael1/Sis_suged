// CLIENTE DE COMUNICAÇÃO COM O SERVIDOR
// Todas as chamadas à API passam por aqui (biblioteca axios).
// O endereço do servidor vem da variável VITE_API_URL; se não existir, usa http://localhost:3001/api.
//
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  timeout: 15000,
});

// Antes de CADA pedido: anexa o token de login (se houver) para o servidor saber quem somos.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Depois de CADA resposta: se o servidor disser "não autorizado" (401, ex.: sessão expirou),
// apaga os dados de login e leva para a tela de login.
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
