import type { FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '../db.js';
import { hashToken } from './session.js';
import type { Usuario } from '../generated/prisma/client.js';

declare module 'fastify' {
  interface FastifyRequest {
    usuario?: Usuario;
    sessaoId?: string;
  }
}

// Preenche request.usuario quando o token é válido. Use como preHandler.
export async function autenticar(request: FastifyRequest, reply: FastifyReply) {
  const cabecalho = request.headers.authorization;
  const token = cabecalho?.startsWith('Bearer ') ? cabecalho.slice(7) : undefined;

  if (!token) {
    return reply.code(401).send({ erro: 'Não autenticado' });
  }

  const sessao = await prisma.sessao.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { usuario: true },
  });

  if (!sessao || sessao.expiraEm < new Date()) {
    return reply.code(401).send({ erro: 'Sessão inválida ou expirada' });
  }

  request.usuario = sessao.usuario;
  request.sessaoId = sessao.id;
}

// Administrador da plataforma: tem todas as permissões. Definido só pelo seed.
export async function ehAdminGlobal(usuarioId: string): Promise<boolean> {
  const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId }, select: { ehAdmin: true } });
  return usuario?.ehAdmin === true;
}

// Só o administrador passa.
export async function exigirAdmin(request: FastifyRequest, reply: FastifyReply) {
  if (!request.usuario?.ehAdmin) {
    return reply.code(403).send({ erro: 'Apenas o administrador pode fazer isso' });
  }
}

// Exige pelo menos um vínculo aprovado (aluno ou professor), ou ser administrador.
// Conta pendente ainda não enxerga catálogo, revisão nem arsenal.
export async function exigirVinculoAprovado(request: FastifyRequest, reply: FastifyReply) {
  if (request.usuario?.ehAdmin) return;

  const vinculo = await prisma.vinculo.findFirst({
    where: { usuarioId: request.usuario!.id, status: 'APROVADO' },
    select: { id: true },
  });
  if (!vinculo) {
    return reply.code(403).send({ erro: 'Sua conta ainda aguarda aprovação' });
  }
}

// Verifica se o usuário é professor aprovado em pelo menos uma instituição (ou administrador).
// Usado no catálogo geral de técnicas, que é compartilhado por todos os professores.
export async function ehAlgumProfessor(usuarioId: string): Promise<boolean> {
  if (await ehAdminGlobal(usuarioId)) return true;
  const vinculo = await prisma.vinculo.findFirst({
    where: { usuarioId, papel: 'PROFESSOR', status: 'APROVADO' },
    select: { id: true },
  });
  return vinculo !== null;
}

// Verifica se o usuário tem vínculo de aluno aprovado na instituição.
export async function ehAlunoAprovado(usuarioId: string, instituicaoId: string): Promise<boolean> {
  const vinculo = await prisma.vinculo.findFirst({
    where: { usuarioId, instituicaoId, papel: 'ALUNO', status: 'APROVADO' },
    select: { id: true },
  });
  return vinculo !== null;
}

// Verifica se o usuário pode gerir a instituição: professor aprovado nela, ou administrador.
export async function ehProfessorAprovado(usuarioId: string, instituicaoId: string): Promise<boolean> {
  if (await ehAdminGlobal(usuarioId)) return true;
  const vinculo = await prisma.vinculo.findFirst({
    where: { usuarioId, instituicaoId, papel: 'PROFESSOR', status: 'APROVADO' },
    select: { id: true },
  });
  return vinculo !== null;
}
