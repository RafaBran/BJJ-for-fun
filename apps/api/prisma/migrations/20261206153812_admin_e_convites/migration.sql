-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "ehAdmin" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Vinculo" ADD COLUMN     "aceitoEm" TIMESTAMP(3);
