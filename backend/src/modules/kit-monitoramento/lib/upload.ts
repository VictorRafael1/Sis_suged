// UPLOAD DE FOTOS DOS KITS
// Configura o "multer", que recebe arquivos enviados pelo site e os salva em disco
// na pasta uploads/kits do servidor.
//
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';

// Pasta onde as fotos ficam; é criada automaticamente se não existir.
export const UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'kits');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Tamanho máximo por foto: 5 MB (pode ser mudado com MAX_PHOTO_SIZE_MB no .env).
const MAX_FILE_SIZE_MB = Number(process.env.MAX_PHOTO_SIZE_MB) || 5;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

// Só aceita imagens JPEG, PNG ou WebP.
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

// Salva com nome aleatório (UUID) para nunca haver dois arquivos com o mesmo nome.
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

// Objeto usado nas rotas: aplica limite de tamanho e recusa tipos de arquivo inválidos.
export const uploadKitPhotos = multer({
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

// Monta o endereço público da foto (ex.: http://servidor/uploads/kits/arquivo.jpg).
export function photoUrl(req: { protocol: string; get(name: string): string | undefined }, filename: string): string {
  return `${req.protocol}://${req.get('host')}/uploads/kits/${filename}`;
}
