import { prisma } from '../db.js';
import { ehAdminGlobal, ehAlunoAprovado, ehProfessorAprovado } from './middleware.js';

export type PapelNaTurma = 'PROFESSOR' | 'ALUNO';

// Descobre se o usuário pode ver a turma, e como: professor da instituição ou aluno matriculado.
export async function papelNaTurma(
  usuarioId: string,
  turmaId: string,
): Promise<{ papel: PapelNaTurma; instituicaoId: string } | null> {
  const turma = await prisma.turma.findUnique({ where: { id: turmaId }, select: { instituicaoId: true } });
  if (!turma) return null;

  if (await ehAdminGlobal(usuarioId)) {
    return { papel: 'PROFESSOR', instituicaoId: turma.instituicaoId };
  }

  if (await ehProfessorAprovado(usuarioId, turma.instituicaoId)) {
    return { papel: 'PROFESSOR', instituicaoId: turma.instituicaoId };
  }

  const matricula = await prisma.matricula.findFirst({
    where: { turmaId, usuarioId, ativa: true },
    select: { id: true },
  });
  if (matricula && (await ehAlunoAprovado(usuarioId, turma.instituicaoId))) {
    return { papel: 'ALUNO', instituicaoId: turma.instituicaoId };
  }

  return null;
}
