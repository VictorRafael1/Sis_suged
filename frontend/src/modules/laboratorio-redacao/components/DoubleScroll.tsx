// CONTÊINER COM DUAS BARRAS DE ROLAGEM HORIZONTAL (em cima e embaixo da tabela), sincronizadas.
// Útil em tabelas largas: o usuário não precisa descer até o fim para rolar para o lado.
//
import { useEffect, useRef, useState } from 'react';

// Container com barra de rolagem horizontal em cima e embaixo (sincronizadas).
export default function DoubleScroll({ children }: { children: React.ReactNode }) {
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  // Mede a largura do conteúdo para a barra de cima ter o mesmo tamanho.
  useEffect(() => {
    const bottom = bottomRef.current;
    if (!bottom) return;
    const measure = () => setWidth(bottom.scrollWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bottom);
    if (bottom.firstElementChild) observer.observe(bottom.firstElementChild);
    return () => observer.disconnect();
  }, []);

  // Evita laço infinito: só copia a posição quando ela realmente mudou
  const sync = (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
    if (from && to && to.scrollLeft !== from.scrollLeft) to.scrollLeft = from.scrollLeft;
  };

  return (
    <div>
      <div ref={topRef} className="overflow-x-auto" onScroll={() => sync(topRef.current, bottomRef.current)}>
        <div style={{ width, height: 1 }} />
      </div>
      <div ref={bottomRef} className="overflow-x-auto" onScroll={() => sync(bottomRef.current, topRef.current)}>
        {children}
      </div>
    </div>
  );
}
