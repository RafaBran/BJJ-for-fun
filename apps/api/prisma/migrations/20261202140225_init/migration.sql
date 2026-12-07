-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('PROFESSOR', 'ALUNO');

-- CreateEnum
CREATE TYPE "StatusVinculo" AS ENUM ('PENDENTE', 'APROVADO', 'RECUSADO');

-- CreateEnum
CREATE TYPE "Faixa" AS ENUM ('BRANCA', 'AZUL', 'ROXA', 'MARROM', 'PRETA');

-- CreateEnum
CREATE TYPE "StatusAula" AS ENUM ('PLANEJADA', 'REALIZADA');

-- CreateEnum
CREATE TYPE "TipoBloco" AS ENUM ('AQUECIMENTO', 'TECNICA', 'DRILL', 'ROLA', 'FECHAMENTO');

-- CreateEnum
CREATE TYPE "CategoriaTecnica" AS ENUM ('GUARDA', 'PASSAGEM', 'FINALIZACAO', 'QUEDA', 'DEFESA', 'OUTRA');

-- CreateEnum
CREATE TYPE "NivelTecnica" AS ENUM ('BASICO', 'INTERMEDIARIO', 'AVANCADO');

-- CreateEnum
CREATE TYPE "SituacaoEvolucao" AS ENUM ('EM_TREINO', 'DOMINADA');

-- CreateEnum
CREATE TYPE "SituacaoArsenal" AS ENUM ('QUERO_APRENDER', 'TREINANDO', 'DOMINADA');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "faixa" "Faixa" NOT NULL DEFAULT 'BRANCA',
    "grau" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sessao" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sessao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Instituicao" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Instituicao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vinculo" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "instituicaoId" TEXT NOT NULL,
    "papel" "Papel" NOT NULL,
    "status" "StatusVinculo" NOT NULL DEFAULT 'PENDENTE',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decididoEm" TIMESTAMP(3),

    CONSTRAINT "Vinculo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Turma" (
    "id" TEXT NOT NULL,
    "instituicaoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "horarios" TEXT,
    "arquivada" BOOLEAN NOT NULL DEFAULT false,
    "responsavelId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Turma_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Matricula" (
    "id" TEXT NOT NULL,
    "turmaId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Matricula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Aula" (
    "id" TEXT NOT NULL,
    "turmaId" TEXT NOT NULL,
    "professorId" TEXT,
    "data" TIMESTAMP(3) NOT NULL,
    "duracaoMin" INTEGER,
    "status" "StatusAula" NOT NULL DEFAULT 'PLANEJADA',
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Aula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlocoAula" (
    "id" TEXT NOT NULL,
    "aulaId" TEXT NOT NULL,
    "tipo" "TipoBloco" NOT NULL,
    "ordem" INTEGER NOT NULL,
    "descricao" TEXT,
    "duracaoMin" INTEGER,

    CONSTRAINT "BlocoAula_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AulaTecnica" (
    "aulaId" TEXT NOT NULL,
    "tecnicaId" TEXT NOT NULL,
    "blocoId" TEXT,

    CONSTRAINT "AulaTecnica_pkey" PRIMARY KEY ("aulaId","tecnicaId")
);

-- CreateTable
CREATE TABLE "Presenca" (
    "id" TEXT NOT NULL,
    "aulaId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Presenca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Confronto" (
    "id" TEXT NOT NULL,
    "aulaId" TEXT NOT NULL,
    "usuarioAId" TEXT NOT NULL,
    "usuarioBId" TEXT NOT NULL,
    "resultado" TEXT,
    "duracaoSeg" INTEGER,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Confronto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tecnica" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" "CategoriaTecnica" NOT NULL,
    "nivel" "NivelTecnica",
    "posicaoOrigem" TEXT,
    "posicaoDestino" TEXT,
    "descricao" TEXT,
    "passos" TEXT[],
    "observacoes" TEXT,
    "varianteDeId" TEXT,
    "criadoPorId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tecnica_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VideoTecnica" (
    "id" TEXT NOT NULL,
    "tecnicaId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "titulo" TEXT,

    CONSTRAINT "VideoTecnica_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TecnicaPreRequisito" (
    "tecnicaId" TEXT NOT NULL,
    "preRequisitoId" TEXT NOT NULL,

    CONSTRAINT "TecnicaPreRequisito_pkey" PRIMARY KEY ("tecnicaId","preRequisitoId")
);

-- CreateTable
CREATE TABLE "EvolucaoTecnica" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tecnicaId" TEXT NOT NULL,
    "situacao" "SituacaoEvolucao" NOT NULL,
    "registradoPorId" TEXT,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EvolucaoTecnica_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemArsenal" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tecnicaId" TEXT NOT NULL,
    "situacao" "SituacaoArsenal" NOT NULL DEFAULT 'QUERO_APRENDER',
    "notas" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ItemArsenal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Aviso" (
    "id" TEXT NOT NULL,
    "turmaId" TEXT NOT NULL,
    "autorId" TEXT,
    "titulo" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "publicadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validoAte" TIMESTAMP(3),

    CONSTRAINT "Aviso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Graduacao" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "faixa" "Faixa" NOT NULL,
    "grau" INTEGER NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "registradoPorId" TEXT,

    CONSTRAINT "Graduacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Sessao_tokenHash_key" ON "Sessao"("tokenHash");

-- CreateIndex
CREATE INDEX "Sessao_usuarioId_idx" ON "Sessao"("usuarioId");

-- CreateIndex
CREATE INDEX "Vinculo_instituicaoId_status_idx" ON "Vinculo"("instituicaoId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Vinculo_usuarioId_instituicaoId_papel_key" ON "Vinculo"("usuarioId", "instituicaoId", "papel");

-- CreateIndex
CREATE UNIQUE INDEX "Matricula_turmaId_usuarioId_key" ON "Matricula"("turmaId", "usuarioId");

-- CreateIndex
CREATE INDEX "Aula_turmaId_data_idx" ON "Aula"("turmaId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "BlocoAula_aulaId_ordem_key" ON "BlocoAula"("aulaId", "ordem");

-- CreateIndex
CREATE INDEX "Presenca_usuarioId_idx" ON "Presenca"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "Presenca_aulaId_usuarioId_key" ON "Presenca"("aulaId", "usuarioId");

-- CreateIndex
CREATE INDEX "Confronto_aulaId_idx" ON "Confronto"("aulaId");

-- CreateIndex
CREATE INDEX "Tecnica_nome_idx" ON "Tecnica"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "EvolucaoTecnica_usuarioId_tecnicaId_key" ON "EvolucaoTecnica"("usuarioId", "tecnicaId");

-- CreateIndex
CREATE UNIQUE INDEX "ItemArsenal_usuarioId_tecnicaId_key" ON "ItemArsenal"("usuarioId", "tecnicaId");

-- CreateIndex
CREATE INDEX "Aviso_turmaId_publicadoEm_idx" ON "Aviso"("turmaId", "publicadoEm");

-- CreateIndex
CREATE INDEX "Graduacao_usuarioId_data_idx" ON "Graduacao"("usuarioId", "data");

-- AddForeignKey
ALTER TABLE "Sessao" ADD CONSTRAINT "Sessao_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vinculo" ADD CONSTRAINT "Vinculo_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vinculo" ADD CONSTRAINT "Vinculo_instituicaoId_fkey" FOREIGN KEY ("instituicaoId") REFERENCES "Instituicao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Turma" ADD CONSTRAINT "Turma_instituicaoId_fkey" FOREIGN KEY ("instituicaoId") REFERENCES "Instituicao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Turma" ADD CONSTRAINT "Turma_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Matricula" ADD CONSTRAINT "Matricula_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Matricula" ADD CONSTRAINT "Matricula_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aula" ADD CONSTRAINT "Aula_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aula" ADD CONSTRAINT "Aula_professorId_fkey" FOREIGN KEY ("professorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlocoAula" ADD CONSTRAINT "BlocoAula_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AulaTecnica" ADD CONSTRAINT "AulaTecnica_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AulaTecnica" ADD CONSTRAINT "AulaTecnica_tecnicaId_fkey" FOREIGN KEY ("tecnicaId") REFERENCES "Tecnica"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AulaTecnica" ADD CONSTRAINT "AulaTecnica_blocoId_fkey" FOREIGN KEY ("blocoId") REFERENCES "BlocoAula"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Presenca" ADD CONSTRAINT "Presenca_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Presenca" ADD CONSTRAINT "Presenca_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Confronto" ADD CONSTRAINT "Confronto_aulaId_fkey" FOREIGN KEY ("aulaId") REFERENCES "Aula"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Confronto" ADD CONSTRAINT "Confronto_usuarioAId_fkey" FOREIGN KEY ("usuarioAId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Confronto" ADD CONSTRAINT "Confronto_usuarioBId_fkey" FOREIGN KEY ("usuarioBId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tecnica" ADD CONSTRAINT "Tecnica_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tecnica" ADD CONSTRAINT "Tecnica_varianteDeId_fkey" FOREIGN KEY ("varianteDeId") REFERENCES "Tecnica"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VideoTecnica" ADD CONSTRAINT "VideoTecnica_tecnicaId_fkey" FOREIGN KEY ("tecnicaId") REFERENCES "Tecnica"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TecnicaPreRequisito" ADD CONSTRAINT "TecnicaPreRequisito_tecnicaId_fkey" FOREIGN KEY ("tecnicaId") REFERENCES "Tecnica"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TecnicaPreRequisito" ADD CONSTRAINT "TecnicaPreRequisito_preRequisitoId_fkey" FOREIGN KEY ("preRequisitoId") REFERENCES "Tecnica"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvolucaoTecnica" ADD CONSTRAINT "EvolucaoTecnica_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvolucaoTecnica" ADD CONSTRAINT "EvolucaoTecnica_tecnicaId_fkey" FOREIGN KEY ("tecnicaId") REFERENCES "Tecnica"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvolucaoTecnica" ADD CONSTRAINT "EvolucaoTecnica_registradoPorId_fkey" FOREIGN KEY ("registradoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemArsenal" ADD CONSTRAINT "ItemArsenal_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemArsenal" ADD CONSTRAINT "ItemArsenal_tecnicaId_fkey" FOREIGN KEY ("tecnicaId") REFERENCES "Tecnica"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aviso" ADD CONSTRAINT "Aviso_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Aviso" ADD CONSTRAINT "Aviso_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Graduacao" ADD CONSTRAINT "Graduacao_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Graduacao" ADD CONSTRAINT "Graduacao_registradoPorId_fkey" FOREIGN KEY ("registradoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
