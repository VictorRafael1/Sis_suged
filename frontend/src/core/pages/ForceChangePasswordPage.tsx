// TELA DE TROCA OBRIGATÓRIA DE SENHA: aparece quando o administrador redefiniu a senha do usuário
// (senha provisória) e ele precisa criar uma nova antes de usar o sistema.
//
import { useState } from 'react';
import { changePassword } from '../api/auth';
import { useAuth } from '../hooks/useAuth';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function ForceChangePasswordPage() {
  const { login, logout } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Ao enviar: confere tamanho (6+) e se as duas senhas são iguais, envia ao servidor e, se der certo, entra no sistema.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) { setError('Senha deve ter ao menos 6 caracteres'); return; }
    if (newPassword !== confirmPassword) { setError('As senhas não coincidem'); return; }
    setLoading(true);
    setError('');
    try {
      const { data } = await changePassword(newPassword);
      login(data.user, data.token);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error ?? 'Erro ao definir nova senha');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-8">
        <h1 className="text-xl font-bold text-gray-900 mb-1">Defina sua nova senha</h1>
        <p className="text-sm text-gray-500 mb-6">
          Por segurança, você precisa criar uma nova senha antes de continuar.
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">{error}</div>
        )}

        {/* Formulário com a nova senha e a confirmação */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nova Senha"
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
          />
          <Input
            label="Confirmar Senha"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <Button type="submit" loading={loading} className="w-full justify-center">
            Salvar Nova Senha
          </Button>
        </form>

        <button
          type="button"
          onClick={logout}
          className="w-full text-center text-xs text-gray-400 hover:text-gray-600 mt-4"
        >
          Sair
        </button>
      </div>
    </div>
  );
}
