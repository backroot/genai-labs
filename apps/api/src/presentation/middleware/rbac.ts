import type { MiddlewareHandler } from 'hono';
import { toErrorResponse } from './error-handler';
import type { AppEnv } from '../app-context';
import { getAuth } from '../context-helpers';

/**
 * RBAC 権限チェック
 */
export const requireRole = (roles: Array<'admin' | 'editor' | 'viewer'>): MiddlewareHandler<AppEnv> => {
  return async (c, next) => {
    const auth = getAuth(c);
    if (!auth?.role || !roles.includes(auth.role)) {
      return toErrorResponse(c, 'FORBIDDEN', 'Insufficient permissions', 403);
    }
    await next();
  };
};
