// CAMPO DE DOCUMENTO: o usuário pode colar um link OU enviar um arquivo (PDF, Word ou imagem).
// Usado para o estatuto e a ata de posse. O arquivo só é enviado quando o formulário é salvo.
//
import { useRef } from 'react';
import Input from '@/core/components/ui/Input';

interface DocumentFieldProps {
  label: string;
  url: string;
  onUrlChange: (url: string) => void;
  file: File | null;
  onFileChange: (file: File | null) => void;
}

export default function DocumentField({ label, url, onUrlChange, file, onFileChange }: DocumentFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <Input
        label={label}
        value={file ? '' : url}
        onChange={(e) => onUrlChange(e.target.value)}
        placeholder="https://drive.google.com/..."
        disabled={!!file}
      />
      <div className="mt-1.5 flex items-center gap-2">
        <label className="text-xs text-blue-600 hover:underline cursor-pointer">
          {file ? 'Trocar arquivo' : 'ou enviar um arquivo (PDF, imagem)'}
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) { onFileChange(f); onUrlChange(''); }
            }}
          />
        </label>
        {file && (
          <span className="text-xs text-gray-500 flex items-center gap-1">
            {file.name}
            <button
              type="button"
              onClick={() => { onFileChange(null); if (inputRef.current) inputRef.current.value = ''; }}
              className="text-gray-400 hover:text-red-500"
            >
              ×
            </button>
          </span>
        )}
      </div>
    </div>
  );
}
