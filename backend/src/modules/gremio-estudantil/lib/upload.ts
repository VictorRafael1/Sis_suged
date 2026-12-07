// UPLOAD DE DOCUMENTOS DOS GRÊMIOS (estatuto e ata de posse)
// Salva os arquivos na pasta uploads/gremios do servidor.
//
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';

export const UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'gremios');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Tamanho máximo: 10 MB (pode ser mudado com MAX_DOCUMENT_SIZE_MB no .env).
const MAX_FILE_SIZE_MB = Number(process.env.MAX_DOCUMENT_SIZE_MB) || 10;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

// Tipos aceitos: PDF, Word (DOC/DOCX), JPG e PNG.
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
]);

// Nome aleatório (UUID) para o arquivo nunca sobrescrever outro.
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

export const uploadGremioDocument = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

// Monta o endereço público do arquivo.
export function documentUrl(req: { protocol: string; get(name: string): string | undefined }, filename: string): string {
  return `${req.protocol}://${req.get('host')}/uploads/gremios/${filename}`;
}

// Apaga o arquivo do disco, mas SÓ se ele foi enviado para este sistema
// (links externos digitados à mão são ignorados).
export function unlinkIfLocalDocument(url?: string | null) {
  if (!url || !url.includes('/uploads/gremios/')) return;
  const filename = url.split('/uploads/gremios/')[1];
  if (!filename) return;
  fs.unlink(path.join(UPLOAD_DIR, filename), (err) => {
    if (err) console.error('Falha ao remover arquivo:', err);
  });
}
