// "ESQUELETOS" DE CARREGAMENTO: retângulos cinza pulsando enquanto os dados chegam.
//
interface SkeletonProps {
  className?: string;
}

// Retângulo cinza genérico.
export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div className={`animate-pulse bg-gray-200 rounded ${className}`} />
  );
}

// Linha de tabela em carregamento.
export function SkeletonRow({ cols = 5 }: { cols?: number }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <Skeleton className="h-4 w-full" />
        </td>
      ))}
    </tr>
  );
}

// Cartão em carregamento.
export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <Skeleton className="h-4 w-32 mb-3" />
      <Skeleton className="h-8 w-16" />
    </div>
  );
}
