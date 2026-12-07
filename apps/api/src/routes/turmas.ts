import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';
import { autenticar, ehAlunoAprovado, ehProfessorAprovado } from '../auth/middleware.js';

const criarTurmaSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da turma'),
  horarios: z.string().trim().max(200).optional(),
});

const atualizarTurmaSchema = z
  .object({
    nome: z.string().trim().min(2).optional(),
    horarios: z.string().trim().max(200).nullable().optional(),
    arquivada: z.boolean().optional(),
  })
  .refine((dados) => Object.keys(dados).length > 0, 'Informe ao menos um campo');

const matricularSchema = z.object({
  usuarioId: z.uuid('Aluno inválido'),
});

const turmaSelect = { id: true, nome: true, horarios: true, arquivada: true, instituicaoId: true } as const;

export async function rotasTurmas(app: FastifyInstance) {
  // Professor vê todas as turmas da instituição. Aluno vê só as turmas em que está matriculado.
  app.get<{ Params: { instituicaoId: string }; Querystring: { arquivadas?: string } }>(
    '/instituicoes/:instituicaoId/turmas',
    { preHandler: autenticar },
    async (request, reply) => {
      const { instituicaoId } = request.params;
      const usuarioId = request.usuario!.id;

      if (await ehProfessorAprovado(usuarioId, instituicaoId)) {
        const mostrarArquivadas = request.query.arquivadas === 'true';
        return prisma.turma.findMany({
          where: { instituicaoId, ...(mostrarArquivadas ? {} : { arquivada: false }) },
          select: turmaSelect,
          orderBy: { nome: 'asc' },
        });
      }

      if (await ehAlunoAprovado(usuarioId, instituicaoId)) {
        return prisma.turma.findMany({
          where: {
            instituicaoId,
            arquivada: false,
            matriculas: { some: { usuarioId, ativa: true } },
          },
          select: turmaSelect,
          orderBy: { nome: 'asc' },
        });
      }

      return reply.code(403).send({ erro: 'Você não tem vínculo aprovado com esta instituição' });
    },
  );

  // Professor cria turma na instituição (RF-10).
  app.post<{ Params: { instituicaoId: string } }>(
    '/instituicoes/:instituicaoId/turmas',
    { preHandler: autenticar },
    async (request, reply) => {
      const { instituicaoId } = request.params;
      if (!(await ehProfessorAprovado(request.usuario!.id, instituicaoId))) {
        return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
      }

      const dados = criarTurmaSchema.parse(request.body);
      const turma = await prisma.turma.create({
        data: { instituicaoId, nome: dados.nome, horarios: dados.horarios, responsavelId: request.usuario!.id },
        select: turmaSelect,
      });
      return reply.code(201).send(turma);
    },
  );

  // Edita ou arquiva a turma (RF-10).
  app.patch<{ Params: { id: string } }>('/turmas/:id', { preHandler: autenticar }, async (request, reply) => {
    const turma = await prisma.turma.findUnique({ where: { id: request.params.id }, select: { instituicaoId: true } });
    if (!turma) return reply.code(404).send({ erro: 'Turma não encontrada' });

    if (!(await ehProfessorAprovado(request.usuario!.id, turma.instituicaoId))) {
      return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
    }

    const dados = atualizarTurmaSchema.parse(request.body);
    return prisma.turma.update({ where: { id: request.params.id }, data: dados, select: turmaSelect });
  });

  // Lista os alunos matriculados na turma (professor).
  app.get<{ Params: { id: string } }>('/turmas/:id/matriculas', { preHandler: autenticar }, async (request, reply) => {
    const turma = await prisma.turma.findUnique({ where: { id: request.params.id }, select: { instituicaoId: true } });
    if (!turma) return reply.code(404).send({ erro: 'Turma não encontrada' });

    if (!(await ehProfessorAprovado(request.usuario!.id, turma.instituicaoId))) {
      return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
    }

    return prisma.matricula.findMany({
      where: { turmaId: request.params.id, ativa: true },
      select: { usuario: { select: { id: true, nome: true, email: true } }, criadoEm: true },
      orderBy: { criadoEm: 'asc' },
    });
  });

  // Matricula um aluno já aprovado na instituição (RF-12). Só o professor faz isso.
  app.post<{ Params: { id: string } }>('/turmas/:id/matriculas', { preHandler: autenticar }, async (request, reply) => {
    const turma = await prisma.turma.findUnique({ where: { id: request.params.id }, select: { id: true, instituicaoId: true } });
    if (!turma) return reply.code(404).send({ erro: 'Turma não encontrada' });

    if (!(await ehProfessorAprovado(request.usuario!.id, turma.instituicaoId))) {
      return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
    }

    const { usuarioId } = matricularSchema.parse(request.body);
    if (!(await ehAlunoAprovado(usuarioId, turma.instituicaoId))) {
      return reply.code(400).send({ erro: 'O aluno precisa ter vínculo aprovado com a instituição' });
    }

    const matricula = await prisma.matricula.upsert({
      where: { turmaId_usuarioId: { turmaId: turma.id, usuarioId } },
      create: { turmaId: turma.id, usuarioId },
      update: { ativa: true },
      select: { turmaId: true, usuarioId: true, ativa: true },
    });
    return reply.code(201).send(matricula);
  });

  // Remove o aluno da turma (RF-12). Não apaga o histórico de presença.
  app.delete<{ Params: { id: string; usuarioId: string } }>(
    '/turmas/:id/matriculas/:usuarioId',
    { preHandler: autenticar },
    async (request, reply) => {
      const turma = await prisma.turma.findUnique({ where: { id: request.params.id }, select: { instituicaoId: true } });
      if (!turma) return reply.code(404).send({ erro: 'Turma não encontrada' });

      if (!(await ehProfessorAprovado(request.usuario!.id, turma.instituicaoId))) {
        return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
      }

      await prisma.matricula.updateMany({
        where: { turmaId: request.params.id, usuarioId: request.params.usuarioId },
        data: { ativa: false },
      });
      return reply.code(204).send();
    },
  );
}
