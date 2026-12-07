import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';
import { autenticar } from '../auth/middleware.js';
import { papelNaTurma } from '../auth/acesso.js';

// Avisos por turma (RF-78 a RF-80). Alunos leem; não há comentários nem respostas.

const avisoSchema = z.object({
  titulo: z.string().trim().min(2, 'Informe o título').max(120),
  texto: z.string().trim().min(1, 'Informe o texto').max(3000),
  validoAte: z.coerce.date().nullable().optional(),
});

const avisoSelect = {
  id: true,
  titulo: true,
  texto: true,
  publicadoEm: true,
  validoAte: true,
  autor: { select: { id: true, nome: true } },
} as const;

export async function rotasAvisos(app: FastifyInstance) {
  app.get<{ Params: { turmaId: string } }>('/turmas/:turmaId/avisos', { preHandler: autenticar }, async (request, reply) => {
    const acesso = await papelNaTurma(request.usuario!.id, request.params.turmaId);
    if (!acesso) return reply.code(403).send({ erro: 'Sem acesso a esta turma' });

    // Aluno não vê avisos já vencidos.
    const vencimento =
      acesso.papel === 'ALUNO' ? { OR: [{ validoAte: null }, { validoAte: { gte: new Date() } }] } : {};

    return prisma.aviso.findMany({
      where: { turmaId: request.params.turmaId, ...vencimento },
      select: avisoSelect,
      orderBy: { publicadoEm: 'desc' },
    });
  });

  app.post<{ Params: { turmaId: string } }>('/turmas/:turmaId/avisos', { preHandler: autenticar }, async (request, reply) => {
    const acesso = await papelNaTurma(request.usuario!.id, request.params.turmaId);
    if (!acesso || acesso.papel !== 'PROFESSOR') {
      return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
    }

    const dados = avisoSchema.parse(request.body);
    const aviso = await prisma.aviso.create({
      data: {
        turmaId: request.params.turmaId,
        autorId: request.usuario!.id,
        titulo: dados.titulo,
        texto: dados.texto,
        validoAte: dados.validoAte ?? null,
      },
      select: avisoSelect,
    });
    return reply.code(201).send(aviso);
  });

  app.delete<{ Params: { id: string } }>('/avisos/:id', { preHandler: autenticar }, async (request, reply) => {
    const aviso = await prisma.aviso.findUnique({ where: { id: request.params.id }, select: { turmaId: true } });
    if (!aviso) return reply.code(404).send({ erro: 'Aviso não encontrado' });

    const acesso = await papelNaTurma(request.usuario!.id, aviso.turmaId);
    if (!acesso || acesso.papel !== 'PROFESSOR') {
      return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
    }

    await prisma.aviso.delete({ where: { id: request.params.id } });
    return reply.code(204).send();
  });
}
