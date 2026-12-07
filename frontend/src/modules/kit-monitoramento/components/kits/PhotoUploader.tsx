// ENVIO DE FOTOS: o usuário escolhe imagens (JPG, PNG ou WEBP de até 5 MB) e vê as miniaturas.
// Dois modos (propriedade "mode"):
//   deferred  = só guarda os arquivos no navegador (usado no cadastro, antes do kit existir);
//   immediate = envia ao servidor assim que escolhe (usado ao editar um kit que já existe).
//
import { useEffect, useRef, useState } from 'react';
import { uploadKitPhotos } from '../../api/kits';

// Tamanho máximo por foto: 5 MB (igual ao limite do servidor).
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

interface PreviewFile {
  file: File;
  previewUrl: string;
}

interface PhotoUploaderProps {
  /** deferred: só acumula arquivos localmente (usado no cadastro, antes do kit existir). */
  /** immediate: envia para o servidor assim que selecionado (usado na edição de um kit existente). */
  mode: 'deferred' | 'immediate';
  kitId?: string;
  onFilesChange?: (files: File[]) => void;
  onUploaded?: () => void;
}

// Separa os arquivos válidos dos inválidos (tipo ou tamanho), com mensagem de erro para cada inválido.
function validateFiles(files: File[]): { valid: File[]; errors: string[] } {
  const valid: File[] = [];
  const errors: string[] = [];
  for (const file of files) {
    if (!ALLOWED_TYPES.includes(file.type)) {
      errors.push(`${file.name}: tipo não permitido (envie JPG, PNG ou WEBP)`);
      continue;
    }
    if (file.size > MAX_FILE_SIZE) {
      errors.push(`${file.name}: excede o tamanho máximo de 5MB`);
      continue;
    }
    valid.push(file);
  }
  return { valid, errors };
}

export default function PhotoUploader({ mode, kitId, onFilesChange, onUploaded }: PhotoUploaderProps) {
  const [previews, setPreviews] = useState<PreviewFile[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  // previewsRef guarda as miniaturas para liberar a memória quando o componente sair da tela.
  const inputRef = useRef<HTMLInputElement>(null);
  const previewsRef = useRef<PreviewFile[]>([]);

  useEffect(() => {
    previewsRef.current = previews;
  }, [previews]);

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

  // Quando o usuário escolhe arquivos: valida; no modo "deferred" guarda, no "immediate" envia.
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (inputRef.current) inputRef.current.value = '';
    if (files.length === 0) return;

    const { valid, errors: validationErrors } = validateFiles(files);
    setErrors(validationErrors);
    if (valid.length === 0) return;

    if (mode === 'deferred') {
      const newPreviews = valid.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
      const merged = [...previews, ...newPreviews];
      setPreviews(merged);
      onFilesChange?.(merged.map((m) => m.file));
      return;
    }

    if (!kitId) return;
    setUploading(true);
    try {
      await uploadKitPhotos(kitId, valid);
      onUploaded?.();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setErrors((prev) => [...prev, axiosErr.response?.data?.error ?? 'Erro ao enviar foto(s)']);
    } finally {
      setUploading(false);
    }
  };

  const removePreview = (index: number) => {
    const removed = previews[index];
    if (removed) URL.revokeObjectURL(removed.previewUrl);
    const next = previews.filter((_, i) => i !== index);
    setPreviews(next);
    onFilesChange?.(next.map((n) => n.file));
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        disabled={uploading}
        className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
      />
      {uploading && <p className="text-xs text-gray-400 mt-1">Enviando fotos...</p>}
      {errors.length > 0 && (
        <ul className="mt-2 text-xs text-red-600 space-y-0.5">
          {errors.map((err, i) => (
            <li key={i}>{err}</li>
          ))}
        </ul>
      )}
      {mode === 'deferred' && previews.length > 0 && (
        <div className="mt-3 grid grid-cols-4 sm:grid-cols-6 gap-2">
          {previews.map((p, i) => (
            <div key={i} className="relative group aspect-square rounded-lg overflow-hidden border border-gray-200">
              <img src={p.previewUrl} alt={p.file.name} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removePreview(i)}
                className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
