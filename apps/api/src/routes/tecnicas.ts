import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';
import { CategoriaTecnica, NivelTecnica } from '../generated/prisma/client.js';
import { autenticar, ehAdminGlobal, ehAlgumProfessor, exigirVinculoAprovado } from '../auth/middleware.js';

// Catálogo geral de técnicas (RF-23 a RF-28, RF-39).
// Leitura: qualquer usuário logado. Escrita: qualquer professor aprovado.

const camposTecnica = {
  nome: z.string().trim().min(2, 'Informe o nome da técnica'),
  categoria: z.enum(CategoriaTecnica),
  nivel: z.enum(NivelTecnica).nullable().optional(),
  posicaoOrigem: z.string().trim().max(120).nullable().optional(),
  posicaoDestino: z.string().trim().max(120).nullable().optional(),
  descricao: z.string().trim().max(3000).nullable().optional(),
  passos: z.array(z.string().trim().min(1).max(500)).max(50).optional(),
  observacoes: z.string().trim().max(3000).nullable().optional(),
  varianteDeId: z.uuid().nullable().optional(),
};

const criarTecnicaSchema = z.object(camposTecnica);
const atualizarTecnicaSchema = z
  .object(camposTecnica)
  .partial()
  .refine((dados) => Object.keys(dados).length > 0, 'Informe ao menos um campo');

const videoSchema = z.object({
  url: z.url('URL inválida').refine((u) => /^https?:\/\//i.test(u), 'Use um link http ou https'),
  titulo: z.string().trim().max(200).optional(),
});

const preRequisitosSchema = z.object({
  ids: z.array(z.uuid()).max(20),
});

const resumoSelect = {
  id: true,
  nome: true,
  categoria: true,
  nivel: true,
  posicaoOrigem: true,
  posicaoDestino: true,
} as const;

// Editar ou remover vídeos/pré-requisitos: só o professor que cadastrou a técnica.
// Técnicas sem autor registrado (anteriores ao controle) continuam editáveis por qualquer professor aprovado.
async function verificarEdicaoTecnica(usuarioId: string, tecnicaId: string) {
  const tecnica = await prisma.tecnica.findUnique({ where: { id: tecnicaId }, select: { criadoPorId: true } });
  if (!tecnica) return 'nao-encontrada' as const;
  if (await ehAdminGlobal(usuarioId)) return 'ok' as const;
  if (tecnica.criadoPorId && tecnica.criadoPorId !== usuarioId) return 'sem-permissao' as const;
  if (!(await ehAlgumProfessor(usuarioId))) return 'sem-permissao' as const;
  return 'ok' as const;
}

export async function rotasTecnicas(app: FastifyInstance) {
  app.get<{ Querystring: { busca?: string; categoria?: string; posicao?: string } }>(
    '/tecnicas',
    { preHandler: [autenticar, exigirVinculoAprovado] },
    async (request) => {
      const { busca, categoria, posicao } = request.query;
      const categoriaValida = categoria && Object.values(CategoriaTecnica).includes(categoria as never);

      return prisma.tecnica.findMany({
        where: {
          ...(busca ? { nome: { contains: busca, mode: 'insensitive' } } : {}),
          ...(categoriaValida ? { categoria: categoria as CategoriaTecnica } : {}),
          ...(posicao
            ? {
                OR: [
                  { posicaoOrigem: { contains: posicao, mode: 'insensitive' } },
                  { posicaoDestino: { contains: posicao, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        select: resumoSelect,
        orderBy: { nome: 'asc' },
      });
    },
  );

  app.get<{ Params: { id: string } }>('/tecnicas/:id', { preHandler: [autenticar, exigirVinculoAprovado] }, async (request, reply) => {
    const tecnica = await prisma.tecnica.findUnique({
      where: { id: request.params.id },
      select: {
        ...resumoSelect,
        descricao: true,
        passos: true,
        observacoes: true,
        varianteDe: { select: { id: true, nome: true } },
        variacoes: { select: { id: true, nome: true } },
        videos: { select: { id: true, url: true, titulo: true } },
        preRequisitos: { select: { preRequisito: { select: { id: true, nome: true } } } },
      },
    });
    if (!tecnica) return reply.code(404).send({ erro: 'Técnica não encontrada' });

    return {
      ...tecnica,
      preRequisitos: tecnica.preRequisitos.map((p) => p.preRequisito),
    };
  });

  app.post('/tecnicas', { preHandler: [autenticar, exigirVinculoAprovado] }, async (request, reply) => {
    if (!(await ehAlgumProfessor(request.usuario!.id))) {
      return reply.code(403).send({ erro: 'Apenas professores cadastram técnicas' });
    }

    const dados = criarTecnicaSchema.parse(request.body);
    const tecnica = await prisma.tecnica.create({
      data: { ...dados, passos: dados.passos ?? [], criadoPorId: request.usuario!.id },
      select: resumoSelect,
    });
    return reply.code(201).send(tecnica);
  });

  app.patch<{ Params: { id: string } }>('/tecnicas/:id', { preHandler: [autenticar, exigirVinculoAprovado] }, async (request, reply) => {
    const permissao = await verificarEdicaoTecnica(request.usuario!.id, request.params.id);
    if (permissao === 'nao-encontrada') return reply.code(404).send({ erro: 'Técnica não encontrada' });
    if (permissao === 'sem-permissao') return reply.code(403).send({ erro: 'Só o professor que cadastrou a técnica pode alterá-la' });

    const dados = atualizarTecnicaSchema.parse(request.body);
    if (dados.varianteDeId === request.params.id) {
      return reply.code(400).send({ erro: 'Uma técnica não pode ser variação de si mesma' });
    }

    const existe = await prisma.tecnica.findUnique({ where: { id: request.params.id }, select: { id: true } });
    if (!existe) return reply.code(404).send({ erro: 'Técnica não encontrada' });

    return prisma.tecnica.update({ where: { id: request.params.id }, data: dados, select: resumoSelect });
  });

  app.post<{ Params: { id: string } }>('/tecnicas/:id/videos', { preHandler: [autenticar, exigirVinculoAprovado] }, async (request, reply) => {
    const permissao = await verificarEdicaoTecnica(request.usuario!.id, request.params.id);
    if (permissao === 'nao-encontrada') return reply.code(404).send({ erro: 'Técnica não encontrada' });
    if (permissao === 'sem-permissao') return reply.code(403).send({ erro: 'Só o professor que cadastrou a técnica pode alterá-la' });

    const existe = await prisma.tecnica.findUnique({ where: { id: request.params.id }, select: { id: true } });
    if (!existe) return reply.code(404).send({ erro: 'Técnica não encontrada' });

    const dados = videoSchema.parse(request.body);
    const video = await prisma.videoTecnica.create({
      data: { tecnicaId: request.params.id, url: dados.url, titulo: dados.titulo },
      select: { id: true, url: true, titulo: true },
    });
    return reply.code(201).send(video);
  });

  app.delete<{ Params: { id: string; videoId: string } }>(
    '/tecnicas/:id/videos/:videoId',
    { preHandler: [autenticar, exigirVinculoAprovado] },
    async (request, reply) => {
      const permissao = await verificarEdicaoTecnica(request.usuario!.id, request.params.id);
      if (permissao === 'nao-encontrada') return reply.code(404).send({ erro: 'Técnica não encontrada' });
      if (permissao === 'sem-permissao') return reply.code(403).send({ erro: 'Só o professor que cadastrou a técnica pode alterá-la' });

      await prisma.videoTecnica.deleteMany({
        where: { id: request.params.videoId, tecnicaId: request.params.id },
      });
      return reply.code(204).send();
    },
  );

  // Define a lista completa de pré-requisitos (RF-74). Substitui a anterior.
  app.put<{ Params: { id: string } }>('/tecnicas/:id/pre-requisitos', { preHandler: [autenticar, exigirVinculoAprovado] }, async (request, reply) => {
    const permissao = await verificarEdicaoTecnica(request.usuario!.id, request.params.id);
    if (permissao === 'nao-encontrada') return reply.code(404).send({ erro: 'Técnica não encontrada' });
    if (permissao === 'sem-permissao') return reply.code(403).send({ erro: 'Só o professor que cadastrou a técnica pode alterá-la' });

    const { id } = request.params;
    const { ids } = preRequisitosSchema.parse(request.body);
    const unicos = [...new Set(ids)];

    if (unicos.includes(id)) {
      return reply.code(400).send({ erro: 'Uma técnica não pode ser pré-requisito de si mesma' });
    }

    const existe = await prisma.tecnica.count({ where: { id: { in: [id, ...unicos] } } });
    if (existe !== unicos.length + 1) {
      return reply.code(400).send({ erro: 'Uma ou mais técnicas não existem' });
    }

    await prisma.$transaction([
      prisma.tecnicaPreRequisito.deleteMany({ where: { tecnicaId: id } }),
      prisma.tecnicaPreRequisito.createMany({
        data: unicos.map((preRequisitoId) => ({ tecnicaId: id, preRequisitoId })),
      }),
    ]);

    return reply.code(204).send();
  });
}
