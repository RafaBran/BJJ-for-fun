import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '../db.js';

const DIAS_DE_VALIDADE = 30;

// O token em texto puro só existe na resposta do login. No banco fica o hash.
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function criarSessao(usuarioId: string) {
  const token = randomBytes(32).toString('base64url');
  const expiraEm = new Date(Date.now() + DIAS_DE_VALIDADE * 24 * 60 * 60 * 1000);

  await prisma.sessao.create({
    data: { tokenHash: hashToken(token), usuarioId, expiraEm },
  });

  return { token, expiraEm };
}
