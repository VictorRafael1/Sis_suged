-- CreateEnum
CREATE TYPE "Role" AS ENUM ('MASTER', 'OPERATOR');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'OPERATOR';
