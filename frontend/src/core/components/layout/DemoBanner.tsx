// FAIXA DE AVISO DE DEMONSTRAÇÃO: aparece no topo de todas as telas.
// Este projeto é uma versão pública de demonstração: TODOS os dados exibidos são fictícios.
//
export default function DemoBanner({ className = '' }: { className?: string }) {
  return (
    <div role="note" className={`bg-amber-400 text-amber-950 text-center text-xs font-semibold px-3 py-1.5 ${className}`}>
      VERSÃO DE DEMONSTRAÇÃO — todos os dados (escolas, pessoas, contatos, números) são FICTÍCIOS e gerados automaticamente. Nada aqui é real.
    </div>
  );
}
