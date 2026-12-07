import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { ZodError } from 'zod';
import { env } from './env.js';
import { rotasAuth } from './routes/auth.js';
import { rotasVinculos } from './routes/vinculos.js';
import { rotasInstituicoes } from './routes/instituicoes.js';
import { rotasTurmas } from './routes/turmas.js';
import { rotasTecnicas } from './routes/tecnicas.js';
import { rotasAulas } from './routes/aulas.js';
import { rotasAvisos } from './routes/avisos.js';
import { rotasRevisao } from './routes/revisao.js';
import { rotasArsenal } from './routes/arsenal.js';
import { rotasAdmin } from './routes/admin.js';

export function buildApp() {
  const app = Fastify({ logger: true });

  app.register(cors, {
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  // Limite só nas rotas que pedem (global: false), para não atrapalhar o resto da API.
  app.register(rateLimit, { global: false });

  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({ erro: 'Dados inválidos', detalhes: error.issues });
    }

    const status = error.statusCode;
    if (status && status < 500) {
      return reply.code(status).send({ erro: error.message });
    }

    request.log.error(error);
    return reply.code(500).send({ erro: 'Erro interno' });
  });

  app.get('/health', async () => ({ status: 'ok' }));

  app.register(rotasAuth);
  app.register(rotasVinculos);
  app.register(rotasInstituicoes);
  app.register(rotasTurmas);
  app.register(rotasTecnicas);
  app.register(rotasAulas);
  app.register(rotasAvisos);
  app.register(rotasRevisao);
  app.register(rotasArsenal);
  app.register(rotasAdmin);

  return app;
}
