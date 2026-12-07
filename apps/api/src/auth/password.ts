import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback) as (
  senha: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

const KEY_LENGTH = 64;

// Formato armazenado: scrypt$<salt base64>$<hash base64>
export async function hashSenha(senha: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(senha, salt, KEY_LENGTH);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verificarSenha(senha: string, armazenado: string): Promise<boolean> {
  const [algoritmo, saltBase64, hashBase64] = armazenado.split('$');
  if (algoritmo !== 'scrypt' || !saltBase64 || !hashBase64) return false;

  const esperado = Buffer.from(hashBase64, 'base64');
  const calculado = await scrypt(senha, Buffer.from(saltBase64, 'base64'), esperado.length);
  return timingSafeEqual(calculado, esperado);
}
