-- CreateEnum
CREATE TYPE "TipoPergunta" AS ENUM ('POSICAO_ORIGEM', 'PRE_REQUISITO');

-- CreateTable
CREATE TABLE "RespostaRevisao" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tecnicaId" TEXT NOT NULL,
    "tipo" "TipoPergunta" NOT NULL,
    "correta" BOOLEAN NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RespostaRevisao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RespostaRevisao_usuarioId_criadoEm_idx" ON "RespostaRevisao"("usuarioId", "criadoEm");

-- AddForeignKey
ALTER TABLE "RespostaRevisao" ADD CONSTRAINT "RespostaRevisao_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RespostaRevisao" ADD CONSTRAINT "RespostaRevisao_tecnicaId_fkey" FOREIGN KEY ("tecnicaId") REFERENCES "Tecnica"("id") ON DELETE CASCADE ON UPDATE CASCADE;
