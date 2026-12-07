-- AlterTable
ALTER TABLE "User" ADD COLUMN     "canManageKits" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "canManageSchools" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "canTransferKits" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "canViewMap" BOOLEAN NOT NULL DEFAULT true;
