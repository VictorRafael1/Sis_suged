// PÁGINA INICIAL: saudação ao usuário e um cartão para cada módulo do sistema.
// Os cartões vêm da lista MODULES (core/moduleRegistry.ts).
//
import { Link } from 'react-router-dom';
import { MODULES } from '@/core/moduleRegistry';
import { useAuth } from '@/core/hooks/useAuth';

export default function MacroHomePage() {
  const { user } = useAuth();
  // Primeiro nome do usuário, para a saudação "Olá, Fulano".
  const firstName = user?.name?.split(' ')[0];

  return (
    <div className="p-8">
      <div className="bg-blue-900 text-white rounded-2xl px-8 py-10">
        <p className="text-sm text-blue-100/70">Olá{firstName ? `, ${firstName}` : ''}</p>
        <h1 className="font-heading text-4xl font-extrabold mt-1">SUGED</h1>
        <p className="text-blue-100/80 mt-2 max-w-xl">Selecione um módulo para começar.</p>
        {/* Atalho para o Modo Painel (tela cheia para TV) */}
        <Link to="/painel" className="inline-block mt-5 text-sm font-medium bg-white/10 hover:bg-white/20 border border-white/30 rounded-lg px-4 py-2 transition-colors">
          Abrir modo painel (TV) →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">
        {/* Grade de cartões dos módulos (um para cada item de MODULES) */}
        {MODULES.map((mod, i) => (
          <Link
            key={mod.id}
            to={mod.basePath}
            className="group block bg-white border border-gray-200 rounded-2xl p-6 border-t-4 border-t-amber-400 hover:-translate-y-0.5 hover:shadow-lg transition-all"
          >
            <p className="font-heading text-sm font-bold text-amber-500">{String(i + 1).padStart(2, '0')}</p>
            <h2 className="font-heading text-lg font-bold text-gray-900 mt-1">{mod.label}</h2>
            <p className="text-sm text-gray-500 mt-2">{mod.description}</p>
            <p className="text-sm font-semibold text-blue-700 mt-4 group-hover:translate-x-1 transition-transform">Abrir →</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
