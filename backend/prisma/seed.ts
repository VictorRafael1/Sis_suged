// SEED PRINCIPAL: cria os dados mínimos para o sistema funcionar (usuário administrador + modelos de kit).
// Rode (dentro da pasta backend):  npx ts-node prisma/seed.ts
// É seguro rodar mais de uma vez: só cria o que ainda não existe.
//
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { generateRandomPassword } from '../src/core/lib/randomPassword';

// Conexão com o banco.
const prisma = new PrismaClient();

// MODELOS DE KIT e a lista-padrão de equipamentos de cada um.
// Para mudar um equipamento ou quantidade-padrão, edite aqui (vale só para bancos novos;
// em bancos já em uso, edite pela tela "Modelos de Kit" do sistema).
const kitModelsData = [
  {
    name: 'Kit de Mediação',
    equipment: [
      { name: 'Notebook', quantity: 1 },
      { name: 'Projetor Multimídia', quantity: 1 },
      { name: 'Caixa de Som Amplificada', quantity: 1 },
      { name: 'Tablet', quantity: 10 },
      { name: 'Roteador WiFi', quantity: 1 },
      { name: 'Estabilizador', quantity: 1 },
      { name: 'Maleta de Transporte', quantity: 1 },
    ],
  },
  {
    name: 'Kit Modernizado',
    equipment: [
      { name: 'Computador Desktop', quantity: 20 },
      { name: 'Monitor LED', quantity: 20 },
      { name: 'Switch 24 portas', quantity: 1 },
      { name: 'Roteador WiFi', quantity: 1 },
      { name: 'Estabilizador', quantity: 5 },
      { name: 'Impressora Multifuncional', quantity: 1 },
      { name: 'Nobreak', quantity: 2 },
    ],
  },
  {
    name: 'Kit TV Seduc',
    equipment: [
      { name: 'TV 55"', quantity: 1 },
      { name: 'Receptor Digital', quantity: 1 },
      { name: 'Cabo HDMI', quantity: 2 },
      { name: 'Suporte de Parede para TV', quantity: 1 },
      { name: 'Controle Remoto', quantity: 2 },
      { name: 'Régua Elétrica', quantity: 1 },
    ],
  },
  {
    name: 'Kit de Mediação Tecnológica',
    equipment: [
      { name: 'Notebook', quantity: 1 },
      { name: 'Projetor Multimídia', quantity: 1 },
      { name: 'Caixa de Som Amplificada', quantity: 1 },
      { name: 'Tablet', quantity: 10 },
      { name: 'Roteador WiFi', quantity: 1 },
      { name: 'Estabilizador', quantity: 1 },
      { name: 'Maleta de Transporte', quantity: 1 },
    ],
  },
  {
    name: 'Kit Sala Modelo',
    equipment: [
      { name: 'Computador Desktop', quantity: 1 },
      { name: 'Monitor LED', quantity: 1 },
      { name: 'Projetor Multimídia', quantity: 1 },
      { name: 'Tela de Projeção', quantity: 1 },
      { name: 'TV 55"', quantity: 1 },
      { name: 'Caixa de Som Amplificada', quantity: 2 },
      { name: 'Tablet', quantity: 15 },
      { name: 'Roteador WiFi', quantity: 2 },
      { name: 'Nobreak', quantity: 1 },
      { name: 'Impressora Multifuncional', quantity: 1 },
      { name: 'Webcam', quantity: 1 },
      { name: 'Estabilizador', quantity: 2 },
    ],
  },
];

// Função principal do script.
async function main() {
  console.log('Seeding database...');

  // Cria o administrador inicial. O e-mail e a senha vêm das variáveis ADMIN_EMAIL e ADMIN_PASSWORD (arquivo .env).
  // Se ADMIN_PASSWORD não for definida, o script GERA uma senha aleatória e a mostra UMA vez no terminal.
  // Só cria se não existir e nunca sobrescreve a senha/role de uma conta já existente.
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@exemplo.test';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const senha = process.env.ADMIN_PASSWORD || generateRandomPassword(14);
    await prisma.user.create({
      data: {
        email: adminEmail,
        password: await bcrypt.hash(senha, 10),
        name: 'Administrador',
        role: 'MASTER',
      },
    });
    console.log(`Administrador criado: ${adminEmail}`);
    if (!process.env.ADMIN_PASSWORD) console.log(`Senha gerada (anote agora, não será mostrada de novo): ${senha}`);
  } else {
    console.log('Administrador já existe — nada foi alterado.');
  }

  // Cria cada modelo de kit que ainda não existir.
  // Kit models
  for (const model of kitModelsData) {
    const existing = await prisma.kitModel.findUnique({ where: { name: model.name } });
    if (!existing) {
      await prisma.kitModel.create({
        data: {
          name: model.name,
          equipment: {
            create: model.equipment,
          },
        },
      });
      console.log(`Kit model created: ${model.name}`);
    }
  }

  console.log('Seed completed!');
}

// Executa e, ao final, fecha a conexão com o banco.
main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
