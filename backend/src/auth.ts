import type { RequestHandler } from 'express';
import { HttpError } from './http.js';

export type VerifyToken = (token: string) => Promise<string | null>;

declare module 'express-serve-static-core' {
  interface Request {
    userId?: string;
  }
}

/** Valida el JWT de Supabase que manda el frontend y deja el id del usuario en req.userId. */
export function requireUser(verifyToken: VerifyToken): RequestHandler {
  return (req, _res, next) => {
    const header = req.header('authorization') ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) return next(new HttpError(401, 'unauthorized', 'Inicia sesión para continuar'));
    verifyToken(token)
      .then((userId) => {
        if (!userId) return next(new HttpError(401, 'unauthorized', 'Tu sesión expiró, vuelve a entrar'));
        req.userId = userId;
        next();
      })
      .catch(next);
  };
}
