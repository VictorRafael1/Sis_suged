// useAuth: forma de qualquer página saber QUEM está logado.
// Exemplo de uso dentro de uma página:  const { user, isMaster, can } = useAuth();
//   isMaster -> verdadeiro se for administrador
//   can('canManageKits') -> verdadeiro se tem aquela permissão
//   logout() -> sai do sistema
// (O valor real é fornecido pelo App.tsx.)
//
import { createContext, useContext } from 'react';
import { User, UserPermissions } from '../types';

export interface AuthContextType {
  user: User | null;
  isMaster: boolean;
  can: (permission: keyof UserPermissions) => boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  isMaster: false,
  can: () => false,
  login: () => {},
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);
