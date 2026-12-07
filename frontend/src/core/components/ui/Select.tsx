// CAIXA DE SELEÇÃO simples (lista suspensa) com rótulo e erro opcionais.
// Uso:  <Select label="GRE" options={[{value:'a', label:'A'}]} value={v} onChange={...} />
//
import React from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export default function Select({ label, error, options, placeholder, className = '', id, ...props }: SelectProps) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');
  const currentValue = props.value;
  // Se o valor salvo não está mais nas opções (dado antigo), mostra "(valor antigo)" em vez de perdê-lo.
  const hasUnknownValue =
    typeof currentValue === 'string' && currentValue !== '' && !options.some((opt) => opt.value === currentValue);
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={selectId} className="text-sm font-medium text-gray-700">
          {label}
          {props.required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <select
        {...props}
        id={selectId}
        className={`border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white ${
          error ? 'border-red-400 bg-red-50' : 'border-gray-300'
        } ${className}`}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {hasUnknownValue && (
          <option value={currentValue as string}>{currentValue} (valor antigo)</option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
