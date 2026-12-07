import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';
import { StatusAula, TipoBloco, type Prisma } from '../generated/prisma/client.js';
import { autenticar } from '../auth/middleware.js';
import { papelNaTurma } from '../auth/acesso.js';

// Aulas, blocos, técnicas usadas e presença (RF-14 a RF-19, RF-45 a RF-46, RF-70 a RF-73).

const blocoSchema = z.object({
  tipo: z.enum(TipoBloco),
  descricao: z.string().trim().max(2000).nullable().optional(),
  duracaoMin: z.number().int().positive().nullable().optional(),
  tecnicaIds: z.array(z.uuid()).max(30).default([]),
});

const aulaSchema = z.object({
  data: z.coerce.date(),
  duracaoMin: z.number().int().positive().nullable().optional(),
  observacoes: z.string().trim().max(5000).nullable().optional(),
  status: z.enum(StatusAula).default('PLANEJADA'),
  blocos: z.array(blocoSchema).max(20).default([]),
});

const presencaSchema = z.object({
  usuarioIds: z.array(z.uuid()).max(200),
});

const aulaDetalheSelect = {
  id: true,
  turmaId: true,
  data: true,
  duracaoMin: true,
  status: true,
  observacoes: true,
  professorId: true,
  blocos: {
    orderBy: { ordem: 'asc' },
    select: {
      id: true,
      tipo: true,
      ordem: true,
      descricao: true,
      duracaoMin: true,
      tecnicas: { select: { tecnica: { select: { id: true, nome: true, categoria: true } } } },
    },
  },
} as const;

async function carregarAula(aulaId: string) {
  return prisma.aula.findUnique({
    where: { id: aulaId },
    select: { id: true, turmaId: true, status: true },
  });
}

// Confere se todas as técnicas citadas existem no catálogo.
async function tecnicasExistem(blocos: { tecnicaIds: string[] }[]): Promise<boolean> {
  const ids = [...new Set(blocos.flatMap((b) => b.tecnicaIds))];
  if (ids.length === 0) return true;
  const total = await prisma.tecnica.count({ where: { id: { in: ids } } });
  return total === ids.length;
}

// Substitui os blocos e as técnicas de uma aula. Cada técnica aparece uma vez por aula (RF-59).
async function salvarBlocos(tx: Prisma.TransactionClient, aulaId: string, blocos: z.infer<typeof blocoSchema>[]) {
  await tx.aulaTecnica.deleteMany({ where: { aulaId } });
  await tx.blocoAula.deleteMany({ where: { aulaId } });

  const jaRegistradas = new Set<string>();

  for (const [indice, bloco] of blocos.entries()) {
    const criado = await tx.blocoAula.create({
      data: {
        aulaId,
        tipo: bloco.tipo,
        ordem: indice + 1,
        descricao: bloco.descricao ?? null,
        duracaoMin: bloco.duracaoMin ?? null,
      },
      select: { id: true },
    });

    for (const tecnicaId of new Set(bloco.tecnicaIds)) {
      if (jaRegistradas.has(tecnicaId)) continue;
      jaRegistradas.add(tecnicaId);
      await tx.aulaTecnica.create({ data: { aulaId, tecnicaId, blocoId: criado.id } });
    }
  }
}

async function obterDetalhe(aulaId: string) {
  return prisma.aula.findUniqueOrThrow({ where: { id: aulaId }, select: aulaDetalheSelect });
}

export async function rotasAulas(app: FastifyInstance) {
  // Lista as aulas da turma. Aluno vê só as aulas realizadas (RF-17).
  app.get<{ Params: { turmaId: string }; Querystring: { de?: string; ate?: string } }>(
    '/turmas/:turmaId/aulas',
    { preHandler: autenticar },
    async (request, reply) => {
      const acesso = await papelNaTurma(request.usuario!.id, request.params.turmaId);
      if (!acesso) return reply.code(403).send({ erro: 'Sem acesso a esta turma' });

      const { de, ate } = request.query;
      return prisma.aula.findMany({
        where: {
          turmaId: request.params.turmaId,
          ...(acesso.papel === 'ALUNO' ? { status: 'REALIZADA' } : {}),
          ...(de || ate ? { data: { ...(de ? { gte: new Date(de) } : {}), ...(ate ? { lte: new Date(ate) } : {}) } } : {}),
        },
        select: aulaDetalheSelect,
        orderBy: { data: 'desc' },
      });
    },
  );

  // Professor cria aula, planejada ou já realizada (RF-14, RF-70).
  app.post<{ Params: { turmaId: string } }>(
    '/turmas/:turmaId/aulas',
    { preHandler: autenticar },
    async (request, reply) => {
      const acesso = await papelNaTurma(request.usuario!.id, request.params.turmaId);
      if (!acesso || acesso.papel !== 'PROFESSOR') {
        return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
      }

      const dados = aulaSchema.parse(request.body);
      if (!(await tecnicasExistem(dados.blocos))) {
        return reply.code(400).send({ erro: 'Uma ou mais técnicas não existem no catálogo' });
      }

      const aula = await prisma.$transaction(async (tx) => {
        const criada = await tx.aula.create({
          data: {
            turmaId: request.params.turmaId,
            professorId: request.usuario!.id,
            data: dados.data,
            duracaoMin: dados.duracaoMin ?? null,
            observacoes: dados.observacoes ?? null,
            status: dados.status,
          },
          select: { id: true },
        });
        await salvarBlocos(tx, criada.id, dados.blocos);
        return criada;
      });

      return reply.code(201).send(await obterDetalhe(aula.id));
    },
  );

  app.get<{ Params: { id: string } }>('/aulas/:id', { preHandler: autenticar }, async (request, reply) => {
    const aula = await carregarAula(request.params.id);
    if (!aula) return reply.code(404).send({ erro: 'Aula não encontrada' });

    const acesso = await papelNaTurma(request.usuario!.id, aula.turmaId);
    if (!acesso) return reply.code(403).send({ erro: 'Sem acesso a esta aula' });
    if (acesso.papel === 'ALUNO' && aula.status !== 'REALIZADA') {
      return reply.code(404).send({ erro: 'Aula não encontrada' });
    }

    return obterDetalhe(aula.id);
  });

  // Edita a aula. Substitui blocos e técnicas (RF-71). Marcar como REALIZADA torna o registro oficial (RF-72).
  app.put<{ Params: { id: string } }>('/aulas/:id', { preHandler: autenticar }, async (request, reply) => {
    const aula = await carregarAula(request.params.id);
    if (!aula) return reply.code(404).send({ erro: 'Aula não encontrada' });

    const acesso = await papelNaTurma(request.usuario!.id, aula.turmaId);
    if (!acesso || acesso.papel !== 'PROFESSOR') {
      return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
    }

    const dados = aulaSchema.parse(request.body);
    if (!(await tecnicasExistem(dados.blocos))) {
      return reply.code(400).send({ erro: 'Uma ou mais técnicas não existem no catálogo' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.aula.update({
        where: { id: aula.id },
        data: {
          data: dados.data,
          duracaoMin: dados.duracaoMin ?? null,
          observacoes: dados.observacoes ?? null,
          status: dados.status,
          professorId: request.usuario!.id,
        },
      });
      await salvarBlocos(tx, aula.id, dados.blocos);
    });

    return obterDetalhe(aula.id);
  });

  // Só aulas planejadas podem ser excluídas. Aula realizada tem histórico de presença.
  app.delete<{ Params: { id: string } }>('/aulas/:id', { preHandler: autenticar }, async (request, reply) => {
    const aula = await carregarAula(request.params.id);
    if (!aula) return reply.code(404).send({ erro: 'Aula não encontrada' });

    const acesso = await papelNaTurma(request.usuario!.id, aula.turmaId);
    if (!acesso || acesso.papel !== 'PROFESSOR') {
      return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
    }
    if (aula.status === 'REALIZADA') {
      return reply.code(409).send({ erro: 'Aula realizada não pode ser excluída' });
    }

    await prisma.aula.delete({ where: { id: aula.id } });
    return reply.code(204).send();
  });

  app.get<{ Params: { id: string } }>('/aulas/:id/presencas', { preHandler: autenticar }, async (request, reply) => {
    const aula = await carregarAula(request.params.id);
    if (!aula) return reply.code(404).send({ erro: 'Aula não encontrada' });

    const acesso = await papelNaTurma(request.usuario!.id, aula.turmaId);
    if (!acesso || acesso.papel !== 'PROFESSOR') {
      return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
    }

    return prisma.presenca.findMany({
      where: { aulaId: aula.id },
      select: { usuario: { select: { id: true, nome: true } }, criadoEm: true },
      orderBy: { criadoEm: 'asc' },
    });
  });

  // Define a lista de presentes da aula (RF-19, RF-20). Só alunos matriculados na turma podem ser marcados.
  app.put<{ Params: { id: string } }>('/aulas/:id/presencas', { preHandler: autenticar }, async (request, reply) => {
    const aula = await carregarAula(request.params.id);
    if (!aula) return reply.code(404).send({ erro: 'Aula não encontrada' });

    const acesso = await papelNaTurma(request.usuario!.id, aula.turmaId);
    if (!acesso || acesso.papel !== 'PROFESSOR') {
      return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
    }

    const { usuarioIds } = presencaSchema.parse(request.body);
    const unicos = [...new Set(usuarioIds)];

    const matriculados = await prisma.matricula.count({
      where: { turmaId: aula.turmaId, usuarioId: { in: unicos }, ativa: true },
    });
    if (matriculados !== unicos.length) {
      return reply.code(400).send({ erro: 'Todos os presentes precisam estar matriculados na turma' });
    }

    await prisma.$transaction([
      prisma.presenca.deleteMany({ where: { aulaId: aula.id, usuarioId: { notIn: unicos } } }),
      prisma.presenca.createMany({
        data: unicos.map((usuarioId) => ({ aulaId: aula.id, usuarioId })),
        skipDuplicates: true,
      }),
    ]);

    return prisma.presenca.findMany({
      where: { aulaId: aula.id },
      select: { usuario: { select: { id: true, nome: true } }, criadoEm: true },
      orderBy: { criadoEm: 'asc' },
    });
  });
}
