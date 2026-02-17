import type { MiddlewareHandler } from 'hono';
import { verifyJwt } from '../../infrastructure/auth/jwt';
import { toErrorResponse } from './error-handler';
import type { AppEnv, AuthClaims } from '../app-context';

/**
 * Bearer JWT 認証ミドルウェア
 */
export const authMiddleware = (secret: string): MiddlewareHandler<AppEnv> => {
  return async (c, next) => {
    const auth = c.req.header('authorization');
    if (!auth?.startsWith('Bearer ')) {
      return toErrorResponse(c, 'UNAUTHORIZED', 'Missing bearer token', 401);
    }

    try {
      const token = auth.replace('Bearer ', '');
      const claims = await verifyJwt<AuthClaims>(token, secret);
      c.set('auth', claims);
      await next();
    } catch {
      return toErrorResponse(c, 'UNAUTHORIZED', 'Invalid token', 401);
    }
  };
};
