// UPLOAD DE DOCUMENTOS DO MÓDULO UAB / SUPRIMENTO
// Salva arquivos na pasta uploads/uab-suprimento (PDF, Word, Excel, JPG, PNG; até 10 MB).
// Funciona igual ao upload dos grêmios (veja gremio-estudantil/lib/upload.ts).
//
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';

export const UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'uab-suprimento');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const MAX_FILE_SIZE_MB = Number(process.env.MAX_DOCUMENT_SIZE_MB) || 10;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

export const uploadUabDocument = multer({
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
  return `${req.protocol}://${req.get('host')}/uploads/uab-suprimento/${filename}`;
}

// Apaga o arquivo do disco, só se tiver sido enviado para este sistema.
export function unlinkIfLocalDocument(url?: string | null) {
  if (!url || !url.includes('/uploads/uab-suprimento/')) return;
  const filename = url.split('/uploads/uab-suprimento/')[1];
  if (!filename) return;
  fs.unlink(path.join(UPLOAD_DIR, filename), (err) => {
    if (err) console.error('Falha ao remover arquivo:', err);
  });
}
