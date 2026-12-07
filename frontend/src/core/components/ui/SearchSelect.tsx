// CAIXA DE SELEÇÃO COM BUSCA: o usuário digita para filtrar a lista e escolhe uma opção.
// Parâmetros: options (lista de textos), value (valor atual), onChange (chamado ao escolher),
// allowCustom (permite usar um valor digitado que não está na lista).
//
import { useEffect, useMemo, useRef, useState } from 'react';

interface SearchSelectProps {
  label?: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  // permite usar um valor que não está na lista (digitado na busca)
  allowCustom?: boolean;
}

// Ignora acentos e maiúsculas ao buscar.
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Menu suspenso com busca: só aceita valores da lista (digitar apenas filtra as opções).
export default function SearchSelect({ label, options, value, onChange, placeholder = 'Selecione...', required, disabled, allowCustom }: SearchSelectProps) {
  // Estados da caixa: aberta/fechada, texto digitado e item destacado.
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // Lista filtrada pelo que foi digitado.
  const filtered = useMemo(() => {
    const q = norm(query.trim());
    const list = q ? options.filter((o) => norm(o).includes(q)) : options;
    const typed = query.trim();
    return allowCustom && typed && !options.some((o) => norm(o) === q) ? [...list, typed] : list;
  }, [options, query, allowCustom]);

  // Fecha a lista ao clicar fora dela.
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) { setOpen(false); setQuery(''); }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  useEffect(() => { setActive(0); }, [query]);

  // Escolher uma opção.
  const pick = (o: string) => { onChange(o); setOpen(false); setQuery(''); };

  // Teclado: setas movem a seleção, Enter escolhe, Esc fecha.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && open) { e.preventDefault(); if (filtered[active]) pick(filtered[active]); }
    else if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); setQuery(''); }
  };

  return (
    <div className="flex flex-col gap-1" ref={root}>
      {label && (
        <label className="text-sm font-medium text-gray-700">
          {label}{required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          ref={input}
          disabled={disabled}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-8 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition disabled:bg-gray-50"
          placeholder={open ? 'Pesquisar...' : placeholder}
          value={open ? query : value}
          onFocus={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={open}
          autoComplete="off"
        />
        <svg className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
        {open && (
          <ul className="absolute z-50 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg py-1 text-sm">
            {filtered.length === 0 && <li className="px-3 py-2 text-gray-400">Nenhum resultado</li>}
            {filtered.map((o, i) => (
              <li
                key={o}
                onMouseDown={(e) => { e.preventDefault(); pick(o); }}
                onMouseEnter={() => setActive(i)}
                className={`px-3 py-2 cursor-pointer ${i === active ? 'bg-blue-50 text-blue-700' : 'text-gray-700'} ${o === value ? 'font-medium' : ''}`}
              >
                {allowCustom && !options.includes(o) ? `Usar “${o}” (novo)` : o}
              </li>
            ))}
          </ul>
        )}
      </div>
      {/* garante validação nativa de campo obrigatório */}
      {required && <input tabIndex={-1} className="sr-only" aria-hidden value={value} required onChange={() => {}} />}
    </div>
  );
}
