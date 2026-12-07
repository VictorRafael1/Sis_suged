// CONTEÚDO DA JANELA "REDEFINIR SENHA" (usada na tela de Usuários).
// Duas opções: o administrador digita uma senha (manual) ou o sistema gera uma aleatória
// (nesta demonstração, a troca no primeiro acesso não é obrigatória).
//
import { useState } from 'react';
import { UserRecord } from '../../types';
import { resetUserPassword } from '../../api/users';
import Button from '../ui/Button';
import Input from '../ui/Input';

interface ResetPasswordModalProps {
  user: UserRecord;
  onClose: () => void;
  onSuccess: () => void;
}

type Mode = 'manual' | 'random';

export default function ResetPasswordModal({ user, onClose, onSuccess }: ResetPasswordModalProps) {
  const [mode, setMode] = useState<Mode>('manual');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [copied, setCopied] = useState(false);

  // Modo manual: valida a senha digitada e envia.
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) { setError('Senha deve ter ao menos 6 caracteres'); return; }
    if (password !== confirmPassword) { setError('As senhas não coincidem'); return; }
    setLoading(true);
    setError('');
    try {
      await resetUserPassword(user.id, { mode: 'manual', password });
      onSuccess();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error ?? 'Erro ao redefinir senha');
    } finally {
      setLoading(false);
    }
  };

  // Modo aleatório: pede ao servidor para gerar e guarda a senha mostrada.
  const handleGenerateRandom = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await resetUserPassword(user.id, { mode: 'random' });
      setGeneratedPassword(data.generatedPassword ?? '');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error ?? 'Erro ao gerar senha');
    } finally {
      setLoading(false);
    }
  };

  // Copia a senha gerada para a área de transferência.
  const copyGenerated = async () => {
    try {
      await navigator.clipboard.writeText(generatedPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard indisponível — o usuário pode selecionar o texto manualmente
    }
  };

  // Depois de gerar: mostra a senha UMA vez, para o administrador repassar ao usuário.
  if (generatedPassword) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-gray-600">
          Senha gerada para <strong>{user.name}</strong>. Compartilhe com o usuário — ela só será exibida agora.
          Ao entrar no sistema, ele será obrigado a definir uma nova senha.
        </p>
        <div className="flex items-center gap-2">
          <code className="flex-1 bg-gray-100 border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono select-all">
            {generatedPassword}
          </code>
          <Button type="button" variant="secondary" size="sm" onClick={copyGenerated}>
            {copied ? 'Copiado!' : 'Copiar'}
          </Button>
        </div>
        <div className="flex justify-end pt-2 border-t">
          <Button type="button" onClick={onSuccess}>Concluir</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
      )}

      <div className="flex gap-2 border-b">
        <button
          type="button"
          onClick={() => setMode('manual')}
          className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            mode === 'manual' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Definir senha
        </button>
        <button
          type="button"
          onClick={() => setMode('random')}
          className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            mode === 'random' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Gerar senha aleatória
        </button>
      </div>

      {mode === 'manual' ? (
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <Input
            label="Nova Senha"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 6 caracteres"
          />
          <Input
            label="Confirmar Senha"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <div className="flex justify-end gap-3 pt-2 border-t">
            <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={loading}>Redefinir Senha</Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Uma senha aleatória será gerada e aplicada imediatamente. Ao entrar no sistema com ela,{' '}
            <strong>{user.name}</strong> será obrigado a criar uma nova senha antes de continuar.
          </p>
          <div className="flex justify-end gap-3 pt-2 border-t">
            <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button type="button" loading={loading} onClick={handleGenerateRandom}>Gerar Senha Aleatória</Button>
          </div>
        </div>
      )}
    </div>
  );
}
