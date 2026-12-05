import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import type { Repo } from './repo.js';
import { requireUser, type VerifyToken } from './auth.js';
import { exchangesRouter } from './routes/exchanges.js';
import { HttpError } from './http.js';

export interface AppDeps {
  repo: Repo;
  verifyToken: VerifyToken;
  /** Dominio del frontend, o '*' en desarrollo. Varios separados por coma. */
  corsOrigin: string;
}

export function createApp({ repo, verifyToken, corsOrigin }: AppDeps) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((s) => s.trim()) }));
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/api/exchanges', requireUser(verifyToken), exchangesRouter(repo));

  app.use((_req, res) => {
    res.status(404).json({ error: 'not_found', message: 'Ruta no encontrada' });
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.code, message: err.message });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'bad_request', message: 'JSON inválido' });
    }
    console.error(err);
    res.status(500).json({ error: 'server_error', message: 'Algo salió mal, intenta de nuevo' });
  };
  app.use(onError);

  return app;
}
