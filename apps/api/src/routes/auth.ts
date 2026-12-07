import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db.js';
import { hashSenha, verificarSenha } from '../auth/password.js';
import { criarSessao } from '../auth/session.js';
import { autenticar } from '../auth/middleware.js';

const cadastroSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome'),
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  senha: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres').max(200),
  instituicaoId: z.uuid('Instituição inválida'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  senha: z.string().min(1).max(200),
});

// Limite de tentativas: 10 falhas por IP a cada 15 minutos. Acertos não contam.
const limiteAuth = { config: { rateLimit: { max: 10, timeWindow: '15 minutes', skipSuccessfulRequests: true } } };

// Hash fictício para gastar o mesmo tempo quando o e-mail não existe (evita descobrir contas pelo tempo).
let hashFicticio: Promise<string> | undefined;
const obterHashFicticio = () => (hashFicticio ??= hashSenha('senha-ficticia-nunca-usada'));

const MENSAGEM_CADASTRO = 'Cadastro enviado. Aguarde a aprovação do professor da instituição.';

export async function rotasAuth(app: FastifyInstance) {
  // Lista pública de instituições, para o aluno escolher no cadastro.
  app.get('/instituicoes', async () => {
    return prisma.instituicao.findMany({
      where: { ativa: true },
      select: { id: true, nome: true },
      orderBy: { nome: 'asc' },
    });
  });

  // Aluno cria a conta; o vínculo com a instituição nasce PENDENTE (RF-03, RF-04).
  // Resposta igual se o e-mail já existe, para não revelar quais contas existem.
  app.post('/auth/cadastro', limiteAuth, async (request, reply) => {
    const dados = cadastroSchema.parse(request.body);

    const instituicao = await prisma.instituicao.findFirst({
      where: { id: dados.instituicaoId, ativa: true },
      select: { id: true },
    });
    if (!instituicao) {
      return reply.code(400).send({ erro: 'Instituição não encontrada' });
    }

    const existente = await prisma.usuario.findUnique({ where: { email: dados.email }, select: { id: true } });
    if (!existente) {
      const senhaHash = await hashSenha(dados.senha);
      await prisma.usuario.create({
        data: {
          nome: dados.nome,
          email: dados.email,
          senhaHash,
          vinculos: {
            create: { instituicaoId: dados.instituicaoId, papel: 'ALUNO', status: 'PENDENTE' },
          },
        },
      });
    }

    return reply.code(201).send({ mensagem: MENSAGEM_CADASTRO });
  });

  // Login por e-mail e senha. Mesma mensagem para e-mail ou senha errados.
  app.post('/auth/login', limiteAuth, async (request, reply) => {
    const dados = loginSchema.parse(request.body);

    const usuario = await prisma.usuario.findUnique({ where: { email: dados.email } });
    const senhaOk = await verificarSenha(dados.senha, usuario?.senhaHash ?? (await obterHashFicticio()));

    if (!usuario || !senhaOk) {
      return reply.code(401).send({ erro: 'E-mail ou senha inválidos' });
    }

    const sessao = await criarSessao(usuario.id);

    return {
      token: sessao.token,
      expiraEm: sessao.expiraEm,
      usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email },
    };
  });

  app.post('/auth/logout', { preHandler: autenticar }, async (request) => {
    await prisma.sessao.deleteMany({ where: { id: request.sessaoId } });
    return { ok: true };
  });

  // Dados do próprio usuário e situação de cada vínculo.
  app.get('/me', { preHandler: autenticar }, async (request) => {
    const usuario = await prisma.usuario.findUniqueOrThrow({
      where: { id: request.usuario!.id },
      select: {
        id: true,
        nome: true,
        email: true,
        faixa: true,
        grau: true,
        ehAdmin: true,
        vinculos: {
          select: {
            id: true,
            papel: true,
            status: true,
            aceitoEm: true,
            instituicao: { select: { id: true, nome: true } },
          },
        },
      },
    });
    return usuario;
  });
}
