// Cria a conta inicial do professor e a instituição, se ainda não existir.
// Uso: definir SEED_NOME, SEED_EMAIL, SEED_SENHA e SEED_INSTITUICAO e rodar
//   npm run seed:professor
import { prisma } from '../db.js';
import { hashSenha } from '../auth/password.js';

function exigir(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Variável ${nome} é obrigatória`);
  return valor;
}

async function main() {
  const nome = exigir('SEED_NOME');
  const email = exigir('SEED_EMAIL').trim().toLowerCase();
  const senha = exigir('SEED_SENHA');
  const nomeInstituicao = exigir('SEED_INSTITUICAO');

  if (senha.length < 8) throw new Error('SEED_SENHA deve ter pelo menos 8 caracteres');

  const existente = await prisma.usuario.findUnique({ where: { email }, select: { id: true } });
  if (existente) throw new Error(`Já existe um usuário com o e-mail ${email}`);

  const instituicao =
    (await prisma.instituicao.findFirst({ where: { nome: nomeInstituicao } })) ??
    (await prisma.instituicao.create({ data: { nome: nomeInstituicao } }));

  const usuario = await prisma.usuario.create({
    data: {
      nome,
      email,
      senhaHash: await hashSenha(senha),
      vinculos: {
        create: {
          instituicaoId: instituicao.id,
          papel: 'PROFESSOR',
          status: 'APROVADO',
          decididoEm: new Date(),
        },
      },
    },
    select: { id: true, email: true },
  });

  console.log(`Professor criado: ${usuario.email} (instituição: ${instituicao.nome})`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
