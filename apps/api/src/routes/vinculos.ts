import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';
import { autenticar, ehProfessorAprovado } from '../auth/middleware.js';

const statusSchema = z.enum(['PENDENTE', 'APROVADO', 'RECUSADO']).default('PENDENTE');

export async function rotasVinculos(app: FastifyInstance) {
  // Professor lista os alunos da instituição, filtrando por status (RF-05).
  app.get<{ Params: { instituicaoId: string }; Querystring: { status?: string } }>(
    '/instituicoes/:instituicaoId/vinculos',
    { preHandler: autenticar },
    async (request, reply) => {
      const { instituicaoId } = request.params;
      if (!(await ehProfessorAprovado(request.usuario!.id, instituicaoId))) {
        return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
      }

      const status = statusSchema.parse(request.query.status);

      return prisma.vinculo.findMany({
        where: { instituicaoId, papel: 'ALUNO', status },
        select: {
          id: true,
          status: true,
          criadoEm: true,
          usuario: { select: { id: true, nome: true, email: true } },
        },
        orderBy: { criadoEm: 'asc' },
      });
    },
  );

  app.post<{ Params: { id: string } }>('/vinculos/:id/aprovar', { preHandler: autenticar }, (request, reply) =>
    decidirVinculo(request, reply, 'APROVADO'),
  );

  app.post<{ Params: { id: string } }>('/vinculos/:id/recusar', { preHandler: autenticar }, (request, reply) =>
    decidirVinculo(request, reply, 'RECUSADO'),
  );
  // Professor convidado aceita ou recusa o convite. Só o próprio convidado responde (RF-38).
  app.post<{ Params: { id: string } }>('/convites/:id/aceitar', { preHandler: autenticar }, (request, reply) =>
    responderConvite(request, reply, 'APROVADO'),
  );

  app.post<{ Params: { id: string } }>('/convites/:id/recusar', { preHandler: autenticar }, (request, reply) =>
    responderConvite(request, reply, 'RECUSADO'),
  );
}

async function responderConvite(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
  novoStatus: 'APROVADO' | 'RECUSADO',
) {
  // Aceitar só registra o consentimento; a aprovação final é do administrador.
  const convite = await prisma.vinculo.findFirst({
    where: { id: request.params.id, usuarioId: request.usuario!.id, papel: 'PROFESSOR', status: 'PENDENTE', aceitoEm: null },
    select: { id: true },
  });
  if (!convite) return reply.code(404).send({ erro: 'Convite não encontrado' });

  const dados =
    novoStatus === 'APROVADO'
      ? { aceitoEm: new Date() }
      : { status: 'RECUSADO' as const, decididoEm: new Date() };

  return prisma.vinculo.update({
    where: { id: convite.id },
    data: dados,
    select: { id: true, status: true, aceitoEm: true, decididoEm: true },
  });
}

async function decidirVinculo(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
  novoStatus: 'APROVADO' | 'RECUSADO',
) {
  const vinculo = await prisma.vinculo.findUnique({
    where: { id: request.params.id },
    select: { id: true, papel: true, instituicaoId: true },
  });

  if (!vinculo || vinculo.papel !== 'ALUNO') {
    return reply.code(404).send({ erro: 'Vínculo não encontrado' });
  }

  if (!(await ehProfessorAprovado(request.usuario!.id, vinculo.instituicaoId))) {
    return reply.code(403).send({ erro: 'Acesso restrito ao professor da instituição' });
  }

  const atualizado = await prisma.vinculo.update({
    where: { id: vinculo.id },
    data: { status: novoStatus, decididoEm: new Date() },
    select: { id: true, status: true, decididoEm: true },
  });

  return atualizado;
}
