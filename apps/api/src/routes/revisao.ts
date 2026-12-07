import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';
import { TipoPergunta } from '../generated/prisma/client.js';
import { autenticar, exigirVinculoAprovado } from '../auth/middleware.js';

// Revisão ativa (RF-81 a RF-83). Perguntas são geradas a partir do catálogo,
// priorizando as técnicas do Meu Arsenal do aluno (RF-82).
// O gabarito nunca vai na pergunta: o servidor confere a resposta no POST.

type Opcao = { valor: string; rotulo: string };
type Pergunta = { tipo: TipoPergunta; tecnicaId: string; enunciado: string; opcoes: Opcao[] };

const respostaSchema = z.object({
  tipo: z.enum(TipoPergunta),
  tecnicaId: z.uuid(),
  resposta: z.string().min(1).max(200),
});

const perguntasQuerySchema = z.object({
  quantidade: z.coerce.number().int().min(1).max(10).default(5),
});

function embaralhar<T>(itens: T[]): T[] {
  const copia = [...itens];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export async function rotasRevisao(app: FastifyInstance) {
  app.get<{ Querystring: { quantidade?: string } }>('/revisao/perguntas', { preHandler: [autenticar, exigirVinculoAprovado] }, async (request) => {
    const { quantidade } = perguntasQuerySchema.parse(request.query);
    const usuarioId = request.usuario!.id;

    const arsenal = await prisma.itemArsenal.findMany({
      where: { usuarioId, situacao: { not: 'DOMINADA' } },
      select: { tecnicaId: true },
    });
    const prioritarias = new Set(arsenal.map((item) => item.tecnicaId));

    const catalogo = await prisma.tecnica.findMany({
      select: {
        id: true,
        nome: true,
        posicaoOrigem: true,
        preRequisitos: { select: { preRequisito: { select: { id: true, nome: true } } } },
      },
    });

    // Técnicas do arsenal primeiro; dentro de cada grupo, ordem aleatória.
    const candidatas = embaralhar(catalogo).sort(
      (a, b) => Number(prioritarias.has(b.id)) - Number(prioritarias.has(a.id)),
    );

    const perguntas: Pergunta[] = [];

    for (const tecnica of candidatas) {
      if (perguntas.length >= quantidade) break;

      const tipos: TipoPergunta[] = [];
      if (tecnica.posicaoOrigem) tipos.push('POSICAO_ORIGEM');
      if (tecnica.preRequisitos.length > 0) tipos.push('PRE_REQUISITO');
      if (tipos.length === 0) continue;

      const tipo = embaralhar(tipos)[0];
      const pergunta =
        tipo === 'POSICAO_ORIGEM'
          ? await perguntaPosicaoOrigem(tecnica)
          : await perguntaPreRequisito(tecnica);

      if (pergunta) perguntas.push(pergunta);
    }

    return { perguntas };
  });

  app.post('/revisao/respostas', { preHandler: [autenticar, exigirVinculoAprovado] }, async (request, reply) => {
    const dados = respostaSchema.parse(request.body);

    const tecnica = await prisma.tecnica.findUnique({
      where: { id: dados.tecnicaId },
      select: {
        nome: true,
        posicaoOrigem: true,
        preRequisitos: { select: { preRequisito: { select: { id: true, nome: true } } } },
      },
    });
    if (!tecnica) return reply.code(404).send({ erro: 'Técnica não encontrada' });

    let correta: boolean;
    let gabarito: string;

    if (dados.tipo === 'POSICAO_ORIGEM') {
      if (!tecnica.posicaoOrigem) {
        return reply.code(400).send({ erro: 'Esta técnica não tem posição de origem cadastrada' });
      }
      correta = dados.resposta === tecnica.posicaoOrigem;
      gabarito = tecnica.posicaoOrigem;
    } else {
      if (tecnica.preRequisitos.length === 0) {
        return reply.code(400).send({ erro: 'Esta técnica não tem pré-requisitos cadastrados' });
      }
      const ids = tecnica.preRequisitos.map((p) => p.preRequisito.id);
      correta = ids.includes(dados.resposta);
      gabarito = tecnica.preRequisitos.map((p) => p.preRequisito.nome).join(', ');
    }

    await prisma.respostaRevisao.create({
      data: { usuarioId: request.usuario!.id, tecnicaId: dados.tecnicaId, tipo: dados.tipo, correta },
    });

    return { correta, gabarito };
  });

  // Acertos e erros por técnica (RF-83).
  app.get('/revisao/resumo', { preHandler: [autenticar, exigirVinculoAprovado] }, async (request) => {
    const respostas = await prisma.respostaRevisao.findMany({
      where: { usuarioId: request.usuario!.id },
      select: { tecnicaId: true, correta: true, tecnica: { select: { nome: true } } },
    });

    const porTecnica = new Map<string, { tecnicaId: string; nome: string; acertos: number; erros: number }>();
    for (const r of respostas) {
      const atual = porTecnica.get(r.tecnicaId) ?? { tecnicaId: r.tecnicaId, nome: r.tecnica.nome, acertos: 0, erros: 0 };
      if (r.correta) atual.acertos++;
      else atual.erros++;
      porTecnica.set(r.tecnicaId, atual);
    }

    return {
      total: respostas.length,
      acertos: respostas.filter((r) => r.correta).length,
      porTecnica: [...porTecnica.values()].sort((a, b) => a.nome.localeCompare(b.nome)),
    };
  });
}

type TecnicaComPosicao = { id: string; nome: string; posicaoOrigem: string | null };

async function perguntaPosicaoOrigem(tecnica: TecnicaComPosicao): Promise<Pergunta | null> {
  const outras = await prisma.tecnica.findMany({
    where: { id: { not: tecnica.id }, posicaoOrigem: { not: null } },
    select: { posicaoOrigem: true },
  });
  const distratores = [...new Set(outras.map((t) => t.posicaoOrigem!))].filter(
    (p) => p !== tecnica.posicaoOrigem,
  );
  if (distratores.length === 0 || !tecnica.posicaoOrigem) return null;

  const opcoes = embaralhar([tecnica.posicaoOrigem, ...embaralhar(distratores).slice(0, 3)]).map((p) => ({
    valor: p,
    rotulo: p,
  }));

  return {
    tipo: 'POSICAO_ORIGEM',
    tecnicaId: tecnica.id,
    enunciado: `Qual é a posição de origem da técnica "${tecnica.nome}"?`,
    opcoes,
  };
}

async function perguntaPreRequisito(tecnica: {
  id: string;
  nome: string;
  preRequisitos: { preRequisito: { id: string; nome: string } }[];
}): Promise<Pergunta | null> {
  const correto = embaralhar(tecnica.preRequisitos)[0].preRequisito;

  const excluidas = new Set([tecnica.id, ...tecnica.preRequisitos.map((p) => p.preRequisito.id)]);
  const candidatas = await prisma.tecnica.findMany({
    where: { id: { notIn: [...excluidas] } },
    select: { id: true, nome: true },
  });
  const distratores = embaralhar(candidatas).slice(0, 3);
  if (distratores.length === 0) return null;

  const opcoes: Opcao[] = embaralhar([
    { valor: correto.id, rotulo: correto.nome },
    ...distratores.map((t) => ({ valor: t.id, rotulo: t.nome })),
  ]);

  return {
    tipo: 'PRE_REQUISITO',
    tecnicaId: tecnica.id,
    enunciado: `Qual destas técnicas é pré-requisito de "${tecnica.nome}"?`,
    opcoes,
  };
}
