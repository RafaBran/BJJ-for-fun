import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';
import { SituacaoArsenal } from '../generated/prisma/client.js';
import { autenticar, exigirVinculoAprovado } from '../auth/middleware.js';

// Meu Arsenal (RF-40 a RF-44, RF-60). Privado do aluno: ninguém mais lê.

const atualizarSchema = z
  .object({
    situacao: z.enum(SituacaoArsenal).optional(),
    notas: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((dados) => Object.keys(dados).length > 0, 'Informe situacao ou notas');

export async function rotasArsenal(app: FastifyInstance) {
  // Lista o arsenal com a quantidade de contatos do aluno com cada técnica (RF-60).
  // Contato = presença do aluno em aula realizada em que a técnica foi registrada.
  app.get('/meu-arsenal', { preHandler: [autenticar, exigirVinculoAprovado] }, async (request) => {
    const usuarioId = request.usuario!.id;

    const [itens, presencas] = await Promise.all([
      prisma.itemArsenal.findMany({
        where: { usuarioId },
        select: {
          situacao: true,
          notas: true,
          tecnica: { select: { id: true, nome: true, categoria: true, posicaoOrigem: true, posicaoDestino: true } },
        },
        orderBy: { tecnica: { nome: 'asc' } },
      }),
      prisma.presenca.findMany({
        where: { usuarioId, aula: { status: 'REALIZADA' } },
        select: { aula: { select: { tecnicas: { select: { tecnicaId: true } } } } },
      }),
    ]);

    const contatos = new Map<string, number>();
    for (const presenca of presencas) {
      for (const { tecnicaId } of presenca.aula.tecnicas) {
        contatos.set(tecnicaId, (contatos.get(tecnicaId) ?? 0) + 1);
      }
    }

    return itens.map((item) => ({
      ...item,
      contatos: contatos.get(item.tecnica.id) ?? 0,
    }));
  });

  // Adiciona a técnica ao arsenal ou atualiza situação e notas (RF-41, RF-42, RF-43).
  app.put<{ Params: { tecnicaId: string } }>('/meu-arsenal/:tecnicaId', { preHandler: [autenticar, exigirVinculoAprovado] }, async (request, reply) => {
    const { tecnicaId } = request.params;
    const existe = await prisma.tecnica.findUnique({ where: { id: tecnicaId }, select: { id: true } });
    if (!existe) return reply.code(404).send({ erro: 'Técnica não encontrada' });

    const dados = atualizarSchema.parse(request.body);
    const usuarioId = request.usuario!.id;

    return prisma.itemArsenal.upsert({
      where: { usuarioId_tecnicaId: { usuarioId, tecnicaId } },
      create: { usuarioId, tecnicaId, situacao: dados.situacao ?? 'QUERO_APRENDER', notas: dados.notas ?? null },
      update: dados,
      select: { tecnicaId: true, situacao: true, notas: true },
    });
  });

  app.delete<{ Params: { tecnicaId: string } }>('/meu-arsenal/:tecnicaId', { preHandler: [autenticar, exigirVinculoAprovado] }, async (request, reply) => {
    await prisma.itemArsenal.deleteMany({
      where: { usuarioId: request.usuario!.id, tecnicaId: request.params.tecnicaId },
    });
    return reply.code(204).send();
  });
}
