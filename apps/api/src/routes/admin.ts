import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '../db.js';
import { autenticar, exigirAdmin } from '../auth/middleware.js';

// Painel do administrador: aprova professores e lista alunos pendentes de todas as academias.
const vinculoSelect = {
  id: true,
  criadoEm: true,
  aceitoEm: true,
  usuario: { select: { id: true, nome: true, email: true } },
  instituicao: { select: { id: true, nome: true } },
} as const;

export async function rotasAdmin(app: FastifyInstance) {
  const protegida = { preHandler: [autenticar, exigirAdmin] };

  app.get('/admin/aprovacoes', protegida, async () => {
    const [professores, alunos] = await Promise.all([
      prisma.vinculo.findMany({
        where: { papel: 'PROFESSOR', status: 'PENDENTE', aceitoEm: { not: null } },
        select: vinculoSelect,
        orderBy: { aceitoEm: 'asc' },
      }),
      prisma.vinculo.findMany({
        where: { papel: 'ALUNO', status: 'PENDENTE' },
        select: vinculoSelect,
        orderBy: { criadoEm: 'asc' },
      }),
    ]);
    return { professores, alunos };
  });

  app.post<{ Params: { id: string } }>('/admin/professores/:id/aprovar', protegida, (request, reply) =>
    decidirProfessor(request, reply, 'APROVADO'),
  );

  app.post<{ Params: { id: string } }>('/admin/professores/:id/recusar', protegida, (request, reply) =>
    decidirProfessor(request, reply, 'RECUSADO'),
  );

  app.get('/admin/instituicoes', protegida, async () => {
    return prisma.instituicao.findMany({
      select: { id: true, nome: true, ativa: true },
      orderBy: { nome: 'asc' },
    });
  });
}

async function decidirProfessor(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
  novoStatus: 'APROVADO' | 'RECUSADO',
) {
  const vinculo = await prisma.vinculo.findUnique({
    where: { id: request.params.id },
    select: { id: true, papel: true, status: true, aceitoEm: true },
  });
  if (!vinculo || vinculo.papel !== 'PROFESSOR') {
    return reply.code(404).send({ erro: 'Professor não encontrado' });
  }
  if (vinculo.status !== 'PENDENTE' || vinculo.aceitoEm === null) {
    return reply.code(409).send({ erro: 'Este professor não está aguardando aprovação' });
  }

  return prisma.vinculo.update({
    where: { id: vinculo.id },
    data: { status: novoStatus, decididoEm: new Date() },
    select: { id: true, status: true, decididoEm: true },
  });
}
