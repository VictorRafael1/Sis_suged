// ============================================================================
// ROTAS DE KITS (módulo Monitoramento de Kits)
// GET    /api/kits                    -> lista (filtros: modelo, escola, GRE)
// GET    /api/kits/:id                -> detalhe (fotos + histórico de transferências)
// POST   /api/kits                    -> cria kit
// PUT    /api/kits/:id                -> edita observações e equipamentos
// DELETE /api/kits  | /api/kits/:id   -> exclui todos (MASTER) | exclui um
// POST   /api/kits/:id/photos         -> envia fotos
// DELETE /api/kits/:id/photos/:photoId-> remove uma foto
// POST   /api/kits/:id/transfer       -> transfere o kit para outra escola
// POST   /api/kits/import             -> importa kits de uma planilha
// ============================================================================
//
import { Router, Response } from 'express';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import prisma from '../../../core/lib/prisma';
import { authMiddleware, requireManageKits, requireTransferKits, masterOnly, AuthRequest } from '../../../core/middleware/auth';
import { uploadKitPhotos, UPLOAD_DIR, MAX_FILE_SIZE_BYTES, photoUrl } from '../lib/upload';

const MAX_FILE_SIZE_MB = MAX_FILE_SIZE_BYTES / (1024 * 1024);

// Apaga o arquivo da foto do disco do servidor (usado ao excluir foto ou kit).
function unlinkPhoto(filename: string) {
  fs.unlink(path.join(UPLOAD_DIR, filename), (err) => {
    if (err) console.error('Falha ao remover arquivo de foto:', err);
  });
}

// Recebe as fotos enviadas e traduz erros técnicos em mensagens claras
// (arquivo grande demais, tipo inválido...). Se tudo certo, executa "onSuccess".
function handlePhotoUpload(req: AuthRequest, res: Response, onSuccess: () => Promise<void>) {
  uploadKitPhotos.array('photos')(req, res, (err: unknown) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: `Arquivo excede o tamanho máximo de ${MAX_FILE_SIZE_MB}MB` });
        return;
      }
      if (err instanceof Error && err.message === 'INVALID_FILE_TYPE') {
        res.status(400).json({ error: 'Tipo de arquivo não permitido. Envie apenas JPG, PNG ou WEBP' });
        return;
      }
      console.error(err);
      res.status(400).json({ error: 'Erro ao enviar arquivo' });
      return;
    }
    onSuccess().catch((e) => {
      console.error(e);
      res.status(500).json({ error: 'Erro interno do servidor' });
    });
  });
}

// Coordenadas do centro do Piauí: usadas quando não se consegue achar o município no mapa.
const PIAUI_CENTER: [number, number] = [-7.7183, -42.7289];

// Descobre latitude/longitude de um município consultando o Nominatim (OpenStreetMap, gratuito).
async function geocodeMunicipio(nome: string): Promise<[number, number] | null> {
  try {
    const query = encodeURIComponent(`${nome}, Piauí, Brasil`);
    const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1&countrycodes=br`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SistemaMonitoramentoKits/1.0 (seduc-pi)' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ lat: string; lon: string }>;
    if (data.length === 0) return null;
    return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
  } catch {
    return null;
  }
}

// Faz o mesmo para uma lista de municípios, esperando 1,1 s entre consultas (limite do serviço).
// Os que falharem vão para a lista "failed" e ficam no centro do Piauí.
async function geocodeMunicipios(
  nomes: string[]
): Promise<{ cache: Map<string, [number, number]>; failed: string[] }> {
  const cache = new Map<string, [number, number]>();
  const failed: string[] = [];
  for (const nome of nomes) {
    if (!nome || cache.has(nome)) continue;
    const coords = await geocodeMunicipio(nome);
    if (coords) {
      cache.set(nome, coords);
    } else {
      cache.set(nome, PIAUI_CENTER);
      failed.push(nome);
    }
    await new Promise((r) => setTimeout(r, 1100));
  }
  return { cache, failed };
}

const router = Router();
// Exige estar logado.
router.use(authMiddleware);

// Dados para criar um kit: modelo, escola, observação e (opcional) lista de equipamentos.
const createKitSchema = z.object({
  kitModelId: z.string().uuid(),
  schoolId: z.string().uuid(),
  notes: z.string().optional(),
  equipment: z
    .array(
      z.object({
        name: z.string().min(1),
        quantity: z.number().int().min(1),
        notes: z.string().optional(),
      })
    )
    .optional(),
});

// Dados para editar um kit.
const updateKitSchema = z.object({
  notes: z.string().optional(),
  equipment: z.array(
    z.object({
      name: z.string().min(1),
      quantity: z.number().int().min(1),
      notes: z.string().optional(),
    })
  ),
});

// Dados de uma transferência: escola de destino, data e observação.
const transferSchema = z.object({
  toSchoolId: z.string().uuid(),
  transferDate: z.string().datetime(),
  notes: z.string().optional(),
});

// LISTAR kits (filtros opcionais na URL), do mais novo para o mais antigo.
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const { kitModelId, schoolId, gre } = req.query;

  const kits = await prisma.kit.findMany({
    where: {
      ...(kitModelId ? { kitModelId: kitModelId as string } : {}),
      ...(schoolId ? { schoolId: schoolId as string } : {}),
      ...(gre ? { school: { gre: { contains: gre as string, mode: 'insensitive' } } } : {}),
    },
    include: {
      kitModel: true,
      school: true,
      equipment: true,
      _count: { select: { transfers: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(kits);
});

// DETALHE de um kit: modelo, escola, equipamentos, fotos e histórico de transferências.
router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const kit = await prisma.kit.findUnique({
    where: { id: req.params.id },
    include: {
      kitModel: true,
      school: true,
      equipment: true,
      photos: { orderBy: { uploadedAt: 'asc' } },
      transfers: {
        orderBy: { transferDate: 'desc' },
      },
    },
  });
  if (!kit) {
    res.status(404).json({ error: 'Kit não encontrado' });
    return;
  }

  // Acrescenta o endereço (URL) de cada foto.
  const photosWithUrl = kit.photos.map((p) => ({ ...p, url: photoUrl(req, p.filename) }));

  // O histórico guarda só o ID das escolas; buscamos os nomes para mostrar.
  // Enrich transfers with school names
  const fromSchoolIds = kit.transfers.map((t) => t.fromSchoolId);
  const toSchoolIds = kit.transfers.map((t) => t.toSchoolId);
  const allSchoolIds = [...new Set([...fromSchoolIds, ...toSchoolIds])];
  const schools = await prisma.school.findMany({
    where: { id: { in: allSchoolIds } },
    select: { id: true, name: true },
  });
  const schoolMap = Object.fromEntries(schools.map((s) => [s.id, s.name]));

  const enrichedTransfers = kit.transfers.map((t) => ({
    ...t,
    fromSchoolName: schoolMap[t.fromSchoolId] ?? 'Escola removida',
    toSchoolName: schoolMap[t.toSchoolId] ?? 'Escola removida',
  }));

  res.json({ ...kit, photos: photosWithUrl, transfers: enrichedTransfers });
});

// CRIAR kit. Se nenhum equipamento for enviado, copia a lista-padrão do modelo.
router.post('/', requireManageKits, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = createKitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { kitModelId, schoolId, notes, equipment } = parsed.data;

  // If equipment not provided, copy from model template
  let equipmentData: { name: string; quantity: number; notes?: string }[] = (equipment ?? []) as { name: string; quantity: number; notes?: string }[];
  if (equipmentData.length === 0) {
    const model = await prisma.kitModel.findUnique({
      where: { id: kitModelId },
      include: { equipment: true },
    });
    if (!model) {
      res.status(404).json({ error: 'Modelo de kit não encontrado' });
      return;
    }
    equipmentData = model.equipment.map(({ name, quantity, notes }) => ({ name, quantity, notes: notes ?? undefined }));
  }

  const count = await prisma.kit.count();
  // Gera o código permanente do kit: K001, K002, K003...
  const code = `K${String(count + 1).padStart(3, '0')}`;

  const kit = await prisma.kit.create({
    data: {
      code,
      kitModelId,
      schoolId,
      notes,
      equipment: { create: equipmentData },
    },
    include: { kitModel: true, school: true, equipment: true },
  });
  res.status(201).json(kit);
});

// EDITAR kit: troca a lista de equipamentos (apaga a antiga e grava a nova numa só operação).
router.put('/:id', requireManageKits, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = updateKitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { notes, equipment } = parsed.data;

  await prisma.$transaction([
    prisma.equipment.deleteMany({ where: { kitId: req.params.id } }),
    prisma.kit.update({
      where: { id: req.params.id },
      data: {
        notes,
        equipment: { create: equipment as { name: string; quantity: number; notes?: string }[] },
      },
    }),
  ]);

  const kit = await prisma.kit.findUnique({
    where: { id: req.params.id },
    include: { kitModel: true, school: true, equipment: true },
  });
  res.json(kit);
});

// EXCLUIR TODOS os kits (perigoso! só MASTER): apaga histórico, equipamentos, fotos e arquivos.
router.delete('/', masterOnly, async (_req: AuthRequest, res: Response): Promise<void> => {
  const photos = await prisma.kitPhoto.findMany({ select: { filename: true } });
  await prisma.$transaction([
    prisma.transferRecord.deleteMany(),
    prisma.equipment.deleteMany({ where: { kitId: { not: null } } }),
    prisma.kitPhoto.deleteMany(),
    prisma.kit.deleteMany(),
  ]);
  photos.forEach((p) => unlinkPhoto(p.filename));
  res.status(204).send();
});

// EXCLUIR UM kit e tudo que depende dele.
router.delete('/:id', requireManageKits, async (req: AuthRequest, res: Response): Promise<void> => {
  const photos = await prisma.kitPhoto.findMany({ where: { kitId: req.params.id }, select: { filename: true } });
  await prisma.$transaction([
    prisma.transferRecord.deleteMany({ where: { kitId: req.params.id } }),
    prisma.equipment.deleteMany({ where: { kitId: req.params.id } }),
    prisma.kitPhoto.deleteMany({ where: { kitId: req.params.id } }),
    prisma.kit.delete({ where: { id: req.params.id } }),
  ]);
  photos.forEach((p) => unlinkPhoto(p.filename));
  res.status(204).send();
});

// ENVIAR FOTOS do kit.
router.post('/:id/photos', requireManageKits, async (req: AuthRequest, res: Response): Promise<void> => {
  const kit = await prisma.kit.findUnique({ where: { id: req.params.id }, select: { id: true } });
  if (!kit) {
    res.status(404).json({ error: 'Kit não encontrado' });
    return;
  }

  handlePhotoUpload(req, res, async () => {
    const files = (req.files as Express.Multer.File[]) ?? [];
    if (files.length === 0) {
      res.status(400).json({ error: 'Nenhum arquivo enviado' });
      return;
    }

    const created = await prisma.$transaction(
      files.map((f) =>
        prisma.kitPhoto.create({
          data: {
            kitId: kit.id,
            filename: f.filename,
            originalName: f.originalname,
            mimeType: f.mimetype,
            size: f.size,
            uploadedBy: req.userId,
          },
        })
      )
    );

    res.status(201).json(created.map((p) => ({ ...p, url: photoUrl(req, p.filename) })));
  });
});

// REMOVER UMA FOTO (do banco e do disco).
router.delete('/:id/photos/:photoId', requireManageKits, async (req: AuthRequest, res: Response): Promise<void> => {
  const photo = await prisma.kitPhoto.findUnique({ where: { id: req.params.photoId } });
  if (!photo || photo.kitId !== req.params.id) {
    res.status(404).json({ error: 'Foto não encontrada' });
    return;
  }

  await prisma.kitPhoto.delete({ where: { id: photo.id } });
  unlinkPhoto(photo.filename);
  res.status(204).send();
});

// TRANSFERIR kit para outra escola. Registra no histórico e muda a escola do kit,
// tudo junto (se uma parte falhar, nada é gravado).
router.post('/:id/transfer', requireTransferKits, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = transferSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const kit = await prisma.kit.findUnique({ where: { id: req.params.id } });
  if (!kit) {
    res.status(404).json({ error: 'Kit não encontrado' });
    return;
  }

  if (kit.schoolId === parsed.data.toSchoolId) {
    res.status(400).json({ error: 'O kit já está nesta escola' });
    return;
  }

  const [transfer] = await prisma.$transaction([
    prisma.transferRecord.create({
      data: {
        kitId: kit.id,
        fromSchoolId: kit.schoolId,
        toSchoolId: parsed.data.toSchoolId,
        transferDate: new Date(parsed.data.transferDate),
        notes: parsed.data.notes,
      },
    }),
    prisma.kit.update({
      where: { id: kit.id },
      data: { schoolId: parsed.data.toSchoolId },
    }),
  ]);

  res.status(201).json(transfer);
});

// IMPORTAR kits via planilha: cada linha = uma escola + quantidade de kits de mediação.
// Cria a escola se não existir e os kits com a lista-padrão de equipamentos.
router.post('/import', masterOnly, async (req: AuthRequest, res: Response): Promise<void> => {
  const rows: { gre: string; municipio: string; inep: string; schoolName: string; quantity: number }[] = req.body;
  if (!Array.isArray(rows) || rows.length === 0) {
    res.status(400).json({ error: 'Nenhum dado recebido' });
    return;
  }

  // Nome exato do modelo usado na importação (precisa existir cadastrado).
  const MODEL_NAME = 'Kit de Mediação Tecnológica';
  const kitModel = await prisma.kitModel.findFirst({
    where: { name: { equals: MODEL_NAME, mode: 'insensitive' } },
    include: { equipment: true },
  });
  if (!kitModel) {
    res.status(400).json({ error: `Modelo "${MODEL_NAME}" não encontrado no sistema. Cadastre-o antes de importar.` });
    return;
  }

  // Escola-anexo costuma compartilhar o INEP da escola-sede no censo escolar,
  // então o cruzamento é por (inep, nome) — senão anexos diferentes com o mesmo
  // INEP seriam tratados como a mesma escola e teriam seus kits somados juntos.
  const schoolKey = (inep: string, name: string) => `${inep}::${name.trim().toLowerCase()}`;
  const existingSchools = await prisma.school.findMany({ select: { id: true, inep: true, name: true } });
  const schoolByKey = new Map<string, string>(existingSchools.map((s) => [schoolKey(s.inep.trim(), s.name), s.id]));

  // Descobre as coordenadas de cada município da planilha (só uma vez por município).
  const uniqueMunicipios = [...new Set(rows.map((r) => r.municipio?.trim()).filter(Boolean))] as string[];
  const { cache: coordCache, failed: geocodingFailedList } = await geocodeMunicipios(uniqueMunicipios);

  const geocodingFailed = geocodingFailedList.map((municipio) => {
    const municipioRows = rows.filter((r) => r.municipio?.trim() === municipio);
    return {
      municipio,
      schoolCount: municipioRows.length,
      kitCount: municipioRows.reduce((sum, r) => sum + Number(r.quantity || 0), 0),
    };
  });

  let schoolsCreated = 0;
  let schoolsFound = 0;
  let kitsCreated = 0;
  let kitsReplaced = 0;
  const errors: string[] = [];
  const kitCount = await prisma.kit.count();
  let counter = kitCount;
  const resetSchools = new Set<string>();

  // Processa linha por linha; erros de uma linha não impedem as demais (ficam em "errors").
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const line = `Linha ${i + 2}`;
    try {
      const inep = row.inep?.toString().trim().padStart(8, '0').slice(-8);
      if (!inep || inep.length < 7) { errors.push(`${line}: INEP inválido "${row.inep}"`); continue; }
      if (!row.schoolName?.trim()) { errors.push(`${line}: Nome da escola não informado`); continue; }
      const qty = Number(row.quantity);
      if (isNaN(qty) || qty < 0) { errors.push(`${line}: Quantidade de kits inválida`); continue; }

      const key = schoolKey(inep, row.schoolName);
      let schoolId = schoolByKey.get(key);
      if (schoolId) {
        schoolsFound++;
      } else {
        const coords = coordCache.get(row.municipio?.trim()) ?? PIAUI_CENTER;
        const newSchool = await prisma.school.create({
          data: {
            name: row.schoolName.trim(),
            inep,
            gre: row.gre?.trim() || '',
            municipio: row.municipio?.trim() || '',
            lat: coords[0],
            lng: coords[1],
            principalName: '',
            principalPhone: '',
          },
        });
        schoolId = newSchool.id;
        schoolByKey.set(key, schoolId);
        schoolsCreated++;
      }

      // On the first time this import touches a school, replace its existing kits
      // of this model with the total from the spreadsheet, instead of stacking on top.
      // Na primeira vez que a planilha cita uma escola, substitui os kits desse modelo que ela já tinha
      // (evita somar kits em duplicidade se a mesma planilha for importada duas vezes).
      if (!resetSchools.has(schoolId)) {
        resetSchools.add(schoolId);
        const oldKits = await prisma.kit.findMany({
          where: { schoolId, kitModelId: kitModel.id },
          select: { id: true },
        });
        if (oldKits.length > 0) {
          const oldKitIds = oldKits.map((k) => k.id);
          const oldPhotos = await prisma.kitPhoto.findMany({ where: { kitId: { in: oldKitIds } }, select: { filename: true } });
          await prisma.$transaction([
            prisma.transferRecord.deleteMany({ where: { kitId: { in: oldKitIds } } }),
            prisma.equipment.deleteMany({ where: { kitId: { in: oldKitIds } } }),
            prisma.kitPhoto.deleteMany({ where: { kitId: { in: oldKitIds } } }),
            prisma.kit.deleteMany({ where: { id: { in: oldKitIds } } }),
          ]);
          oldPhotos.forEach((p) => unlinkPhoto(p.filename));
          kitsReplaced += oldKitIds.length;
        }
      }

      // Cria a quantidade de kits pedida, cada um com código sequencial.
      for (let k = 0; k < qty; k++) {
        counter++;
        const code = `K${String(counter).padStart(3, '0')}`;
        await prisma.kit.create({
          data: {
            code,
            kitModelId: kitModel.id,
            schoolId,
            equipment: {
              create: kitModel.equipment.map(({ name, quantity, notes }) => ({
                name,
                quantity,
                notes: notes ?? undefined,
              })),
            },
          },
        });
        kitsCreated++;
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`${line}: ${msg.includes('Unique') ? 'INEP ou código duplicado' : msg}`);
    }
  }

  // Relatório final mostrado na tela de importação.
  res.json({ schoolsCreated, schoolsFound, kitsCreated, kitsReplaced, errors, geocodingFailed });
});

export default router;
