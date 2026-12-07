// TELA DE USUÁRIOS (somente MASTER): lista, cria, edita, exclui usuários e redefine senhas.
// Contém também o formulário de usuário (UserForm), usado na janela "Novo/Editar usuário".
//
import { useEffect, useState } from 'react';
import { UserRecord, Role, UserPermissions, DEFAULT_PERMISSIONS } from '../types';
import { getUsers, createUser, updateUser, deleteUser } from '../api/users';
import { useAuth } from '../hooks/useAuth';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import ResetPasswordModal from '../components/users/ResetPasswordModal';

// Opções da caixa "Perfil".
const ROLE_OPTIONS = [
  { value: 'MASTER', label: 'Master — Acesso total' },
  { value: 'OPERATOR', label: 'Operador — Acesso configurável' },
];

// Lista das permissões exibidas no formulário (nome e explicação de cada uma).
// AO CRIAR UMA PERMISSÃO NOVA DE MÓDULO: acrescente uma linha aqui, em core/types.ts,
// em permissionsFromRecord/setAllPermissions/permissionCount abaixo e no backend.
const PERMISSION_LABELS: { key: keyof UserPermissions; label: string; description: string }[] = [
  { key: 'canManageSchools', label: 'Gerenciar Escolas',   description: 'Cadastrar, editar e excluir escolas' },
  { key: 'canManageKits',    label: 'Gerenciar Kits',      description: 'Cadastrar, editar e excluir kits' },
  { key: 'canTransferKits',  label: 'Transferir Kits',     description: 'Mover kits entre escolas' },
  { key: 'canViewMap',       label: 'Painel de Mapa',      description: 'Acessar a geolocalização' },
  { key: 'canManageGremios', label: 'Gerenciar Grêmios',   description: 'Cadastrar, editar e excluir grêmios estudantis' },
  { key: 'canManagePreEnem', label: 'Gerenciar Pré-Enem',  description: 'Cadastrar, editar e excluir ações do Pré-Enem' },
  { key: 'canManageUpes',    label: 'Gerenciar UPES',      description: 'UPES: editar escolhendo opções existentes (Master edita livremente; sem isso, só visualiza)' },
  { key: 'canManageCace',    label: 'Gerenciar CACE',      description: 'Cadastrar, editar e excluir conselhos escolares' },
  { key: 'canManageUabSuprimento', label: 'Gerenciar Suprimento UAB', description: 'Cadastrar, editar e excluir processos de suprimento de fundos UAB e seus documentos' },
  { key: 'canManageGestores', label: 'Gerenciar Gestores Escolar', description: 'Cadastrar, editar e excluir os gestores das escolas e seus contatos' },
  { key: 'canManageCalendarioPreEnem', label: 'Gerenciar Calendário Pré-Enem', description: 'Criar, editar, finalizar e excluir eventos do Calendário Pré-Enem' },
];

interface UserFormData {
  name:        string;
  email:       string;
  role:        Role;
  password:    string;
  permissions: UserPermissions;
}

// Extrai só as permissões de um registro de usuário.
function permissionsFromRecord(u: UserRecord): UserPermissions {
  return {
    canManageSchools: u.canManageSchools,
    canManageKits:    u.canManageKits,
    canTransferKits:  u.canTransferKits,
    canViewMap:       u.canViewMap,
    canManageGremios: u.canManageGremios,
    canManagePreEnem: u.canManagePreEnem,
    canManageUpes:    u.canManageUpes,
    canManageCace:    u.canManageCace,
    canManageUabSuprimento: u.canManageUabSuprimento,
    canManageGestores: u.canManageGestores,
    canManageCalendarioPreEnem: u.canManageCalendarioPreEnem,
  };
}

interface UserFormProps {
  user?: UserRecord;
  onSuccess: () => void;
  onCancel: () => void;
}

// FORMULÁRIO de usuário (serve para criar e para editar).
function UserForm({ user, onSuccess, onCancel }: UserFormProps) {
  // Valores dos campos do formulário.
  const [form, setForm] = useState<UserFormData>({
    name:        user?.name ?? '',
    email:       user?.email ?? '',
    role:        user?.role ?? 'OPERATOR',
    password:    '',
    permissions: user ? permissionsFromRecord(user) : { ...DEFAULT_PERMISSIONS },
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  // Atualiza um campo de texto e limpa o erro dele.
  const set = (field: keyof UserFormData, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: '' }));
    setServerError('');
  };

  // Liga/desliga uma permissão.
  const togglePermission = (key: keyof UserPermissions) => {
    setForm((f) => ({
      ...f,
      permissions: { ...f.permissions, [key]: !f.permissions[key] },
    }));
  };

  // Botões "Marcar tudo" / "Desmarcar tudo".
  const setAllPermissions = (value: boolean) => {
    setForm((f) => ({
      ...f,
      permissions: {
        canManageSchools: value,
        canManageKits:    value,
        canTransferKits:  value,
        canViewMap:       value,
        canManageGremios: value,
        canManagePreEnem: value,
        canManageUpes:    value,
        canManageCace:    value,
        canManageUabSuprimento: value,
        canManageGestores: value,
        canManageCalendarioPreEnem: value,
      },
    }));
  };

  // Regras do formulário: nome 2+ letras, e-mail válido, senha 6+ (obrigatória só ao criar).
  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name || form.name.length < 2)       e.name = 'Nome deve ter ao menos 2 caracteres';
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Email inválido';
    if (!user && (!form.password || form.password.length < 6)) e.password = 'Senha deve ter ao menos 6 caracteres';
    if (user && form.password && form.password.length < 6)     e.password = 'Senha deve ter ao menos 6 caracteres';
    return e;
  };

  // Salvar: edita se já existe usuário, senão cria. Mostra o erro do servidor, se houver.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setLoading(true);
    try {
      if (user) {
        const data: Parameters<typeof updateUser>[1] = {
          name: form.name, email: form.email, role: form.role, permissions: form.permissions,
        };
        if (form.password) data.password = form.password;
        await updateUser(user.id, data);
      } else {
        await createUser({ name: form.name, email: form.email, role: form.role, password: form.password, permissions: form.permissions });
      }
      onSuccess();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setServerError(axiosErr.response?.data?.error ?? 'Erro ao salvar usuário');
    } finally {
      setLoading(false);
    }
  };

  // Para MASTER as permissões ficam desativadas (ele tem acesso total).
  const isMasterRole = form.role === 'MASTER';

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {serverError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{serverError}</div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Input label="Nome" required value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
        <Input label="Email" type="email" required value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Perfil"
          required
          value={form.role}
          onChange={(e) => set('role', e.target.value)}
          options={ROLE_OPTIONS}
        />
        <Input
          label={user ? 'Nova Senha (opcional)' : 'Senha'}
          type="password"
          required={!user}
          value={form.password}
          onChange={(e) => set('password', e.target.value)}
          error={errors.password}
          placeholder={user ? 'Deixe em branco para manter' : 'Mínimo 6 caracteres'}
        />
      </div>

      {/* Permissões — só relevante para Operador */}
      <div className={`rounded-xl border p-4 transition-opacity ${isMasterRole ? 'opacity-40 pointer-events-none' : ''}`}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-sm font-semibold text-gray-800">Permissões</p>
            <p className="text-xs text-gray-500">
              {isMasterRole ? 'Master tem acesso total — não é necessário configurar' : 'Defina o que este operador pode fazer'}
            </p>
          </div>
          {!isMasterRole && (
            <div className="flex gap-2">
              <button type="button" onClick={() => setAllPermissions(true)}  className="text-xs text-blue-600 hover:underline">Marcar tudo</button>
              <span className="text-gray-300">|</span>
              <button type="button" onClick={() => setAllPermissions(false)} className="text-xs text-gray-500 hover:underline">Desmarcar tudo</button>
            </div>
          )}
        </div>

        <div className="space-y-2">
          {PERMISSION_LABELS.map(({ key, label, description }) => (
            <label
              key={key}
              className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                form.permissions[key]
                  ? 'bg-blue-50 border-blue-200'
                  : 'bg-gray-50 border-gray-200'
              }`}
            >
              <input
                type="checkbox"
                checked={form.permissions[key]}
                onChange={() => togglePermission(key)}
                className="w-4 h-4 accent-blue-600"
              />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800">{label}</p>
                <p className="text-xs text-gray-500">{description}</p>
              </div>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                form.permissions[key] ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-500'
              }`}>
                {form.permissions[key] ? 'Permitido' : 'Bloqueado'}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2 border-t">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" loading={loading}>
          {user ? 'Salvar Alterações' : 'Criar Usuário'}
        </Button>
      </div>
    </form>
  );
}

// PÁGINA PRINCIPAL: tabela de usuários.
export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | undefined>();
  const [deletingUser, setDeletingUser] = useState<UserRecord | undefined>();
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [resettingUser, setResettingUser] = useState<UserRecord | undefined>();

  // Busca a lista no servidor (e recarrega depois de qualquer alteração).
  const load = () => getUsers().then((r) => setUsers(r.data));
  useEffect(() => { load(); }, []);

  // Exclui o usuário escolhido; se o servidor recusar, mostra o motivo.
  const handleDelete = async () => {
    if (!deletingUser) return;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await deleteUser(deletingUser.id);
      setDeletingUser(undefined);
      load();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } };
      setDeleteError(e.response?.data?.error ?? 'Erro ao excluir');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Quantas permissões o usuário tem (para avisar "Sem permissões").
  const permissionCount = (u: UserRecord) =>
    [u.canManageSchools, u.canManageKits, u.canTransferKits, u.canViewMap, u.canManageGremios, u.canManagePreEnem, u.canManageUpes, u.canManageCace, u.canManageUabSuprimento, u.canManageGestores, u.canManageCalendarioPreEnem].filter(Boolean).length;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usuários</h1>
          <p className="text-gray-500 text-sm mt-1">{users.length} usuário(s) cadastrado(s)</p>
        </div>
        <Button onClick={() => { setEditingUser(undefined); setModalOpen(true); }}>
          + Novo Usuário
        </Button>
      </div>

      {users.length === 0 ? (
        <EmptyState message="Nenhum usuário encontrado" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Nome</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Perfil</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Permissões</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {u.name}
                    {u.id === currentUser?.id && (
                      <span className="ml-2 text-xs text-gray-400">(você)</span>
                    )}
                    {u.mustChangePassword && (
                      <span className="ml-2 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                        Aguardando troca de senha
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <Badge
                      label={u.role === 'MASTER' ? 'Master' : 'Operador'}
                      variant={u.role === 'MASTER' ? 'orange' : 'gray'}
                    />
                  </td>
                  <td className="px-4 py-3">
                    {u.role === 'MASTER' ? (
                      <span className="text-xs text-gray-400 italic">Acesso total</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {PERMISSION_LABELS.map(({ key, label }) => (
                          u[key] ? (
                            <span key={key} className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                              {label}
                            </span>
                          ) : null
                        ))}
                        {permissionCount(u) === 0 && (
                          <span className="text-xs text-red-500">Sem permissões</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { setEditingUser(u); setModalOpen(true); }}
                      >
                        Editar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setResettingUser(u)}
                      >
                        Redefinir Senha
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-50"
                        disabled={u.id === currentUser?.id}
                        onClick={() => { setDeletingUser(u); setDeleteError(''); }}
                      >
                        Excluir
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Janela de criar/editar usuário */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? 'Editar Usuário' : 'Novo Usuário'}
        size="lg"
      >
        <UserForm
          user={editingUser}
          onSuccess={() => { setModalOpen(false); load(); }}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      {/* Janela de redefinir senha */}
      <Modal
        open={!!resettingUser}
        onClose={() => setResettingUser(undefined)}
        title={`Redefinir Senha${resettingUser ? ` — ${resettingUser.name}` : ''}`}
        size="md"
      >
        {resettingUser && (
          <ResetPasswordModal
            user={resettingUser}
            onClose={() => setResettingUser(undefined)}
            onSuccess={() => { setResettingUser(undefined); load(); }}
          />
        )}
      </Modal>

      {/* Confirmação de exclusão (ou aviso de erro, se não puder excluir) */}
      {deletingUser && (
        deleteError ? (
          <Modal open onClose={() => setDeletingUser(undefined)} title="Não é possível excluir" size="sm">
            <p className="text-sm text-red-600 mb-4">{deleteError}</p>
            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setDeletingUser(undefined)}>Fechar</Button>
            </div>
          </Modal>
        ) : (
          <ConfirmDialog
            open
            onClose={() => setDeletingUser(undefined)}
            onConfirm={handleDelete}
            title="Excluir Usuário"
            message={`Tem certeza que deseja excluir "${deletingUser.name}"?`}
            confirmLabel="Excluir"
            loading={deleteLoading}
          />
        )
      )}
    </div>
  );
}
