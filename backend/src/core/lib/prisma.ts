// CONEXÃO COM O BANCO DE DADOS
// Cria UMA única conexão (Prisma) que todo o sistema reaproveita.
// Para falar com o banco, qualquer arquivo faz: import prisma from '.../lib/prisma'
// e usa, por exemplo, prisma.school.findMany() (as tabelas estão em prisma/schema.prisma).
//
import { PrismaClient } from '@prisma/client';

// O endereço do banco vem da variável DATABASE_URL (arquivo .env).
const prisma = new PrismaClient();

export default prisma;
