import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().default(3333),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
  // Lista de origens separadas por vírgula. Sem '*': o app nativo não envia Origin, então não precisa.
  CORS_ORIGIN: z.string().default('http://localhost:8081'),
});

export const env = schema.parse(process.env);
