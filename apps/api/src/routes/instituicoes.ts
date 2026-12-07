import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';
import { autenticar, exigirAdmin, ehProfessorAprovado } from '../auth/middleware.js';

const criarSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da academia'),
});

const atualizarSchema = z
  .object({
    nome: z.string().trim().min(2).optional(),
    ativa: z.boolean().optional(),
  })
  .refine((dados) => Object.keys(dados).length > 0, 'Informe ao menos um campo');

const convidarSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
});

export async function rotasInstituicoes(app: FastifyInstance) {
  // Só o administrador cria academias (RF-35).
  app.post('/instituicoes', { preHandler: [autenticar, exigirAdmin] }, async (request, reply) => {
    const dados = criarSchema.parse(request.body);
    const instituicao = await prisma.instituicao.create({
      data: { nome: dados.nome },
      select: { id: true, nome: true, ativa: true },
    });
    return reply.code(201).send(instituicao);
  });

  // Edita nome ou arquiva a academia (professor da academia ou administrador).
  // Dados de uma academia para quem a gere (inclui se está arquivada, para permitir reativar).
  app.get<{ Params: { id: string } }>('/instituicoes/:id', { preHandler: autenticar }, async (request, reply) => {
    const { id } = request.params;
    if (!(await ehProfessorAprovado(request.usuario!.id, id))) {
      return reply.code(403).send({ erro: 'Acesso restrito ao professor da academia' });
    }
    const instituicao = await prisma.instituicao.findUnique({ where: { id }, select: { id: true, nome: true, ativa: true } });
    if (!instituicao) return reply.code(404).send({ erro: 'Academia não encontrada' });
    return instituicao;
  });

  app.patch<{ Params: { id: string } }>('/instituicoes/:id', { preHandler: autenticar }, async (request, reply) => {
    const { id } = request.params;
    if (!(await ehProfessorAprovado(request.usuario!.id, id))) {
      return reply.code(403).send({ erro: 'Acesso restrito ao professor da academia' });
    }

    const dados = atualizarSchema.parse(request.body);
    return prisma.instituicao.update({
      where: { id },
      data: dados,
      select: { id: true, nome: true, ativa: true },
    });
  });

  // Convida um professor pelo e-mail (professor da academia ou administrador).
  // O convite fica pendente até o convidado aceitar e o administrador aprovar.
  app.post<{ Params: { id: string } }>(
    '/instituicoes/:id/professores',
    { preHandler: autenticar },
    async (request, reply) => {
      const { id } = request.params;
      if (!(await ehProfessorAprovado(request.usuario!.id, id))) {
        return reply.code(403).send({ erro: 'Acesso restrito ao professor da academia' });
      }

      const { email } = convidarSchema.parse(request.body);
      const usuario = await prisma.usuario.findUnique({ where: { email }, select: { id: true, nome: true, email: true } });
      if (!usuario) {
        return reply.code(404).send({ erro: 'Nenhuma conta com este e-mail' });
      }

      const existente = await prisma.vinculo.findUnique({
        where: { usuarioId_instituicaoId_papel: { usuarioId: usuario.id, instituicaoId: id, papel: 'PROFESSOR' } },
        select: { status: true },
      });
      if (existente && existente.status !== 'RECUSADO') {
        return reply.code(200).send({ professor: usuario, status: existente.status });
      }

      await prisma.vinculo.upsert({
        where: { usuarioId_instituicaoId_papel: { usuarioId: usuario.id, instituicaoId: id, papel: 'PROFESSOR' } },
        create: { usuarioId: usuario.id, instituicaoId: id, papel: 'PROFESSOR', status: 'PENDENTE' },
        update: { status: 'PENDENTE', aceitoEm: null, decididoEm: null },
      });

      return reply.code(201).send({ professor: usuario, status: 'PENDENTE' });
    },
  );
}
