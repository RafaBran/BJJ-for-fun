// Cria (ou promove) o administrador da plataforma. Só este script concede o papel de admin.
// Uso: definir SEED_ADMIN_NOME, SEED_ADMIN_EMAIL e SEED_ADMIN_SENHA e rodar
//   npm run seed:admin
import { prisma } from '../db.js';
import { hashSenha } from '../auth/password.js';

function exigir(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Variável ${nome} é obrigatória`);
  return valor;
}

async function main() {
  const nome = exigir('SEED_ADMIN_NOME');
  const email = exigir('SEED_ADMIN_EMAIL').trim().toLowerCase();
  const senha = exigir('SEED_ADMIN_SENHA');
  if (senha.length < 8) throw new Error('SEED_ADMIN_SENHA deve ter pelo menos 8 caracteres');

  const existente = await prisma.usuario.findUnique({ where: { email }, select: { id: true } });
  if (existente) {
    await prisma.usuario.update({ where: { id: existente.id }, data: { ehAdmin: true } });
    console.log(`Conta existente promovida a administrador: ${email}`);
    return;
  }

  await prisma.usuario.create({
    data: { nome, email, senhaHash: await hashSenha(senha), ehAdmin: true },
  });
  console.log(`Administrador criado: ${email}`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
