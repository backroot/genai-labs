import { OpenAPIHono, createRoute } from '@hono/zod-openapi';
import { z } from '@hono/zod-openapi';
import { prisma } from '../../infrastructure/db/prisma';
import type { AppEnv } from '../app-context';

/**
 * ヘルスチェックルーター
 */
export const createHealthRouter = () => {
  const router = new OpenAPIHono<AppEnv>();

  router.openapi(
    createRoute({
      method: 'get',
      path: '/health',
      responses: {
        200: {
          description: 'ok',
          content: { 'application/json': { schema: z.object({ status: z.string(), timestamp: z.string() }) } },
        },
      },
      tags: ['health'],
    }),
    async (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }),
  );

  router.openapi(
    createRoute({
      method: 'get',
      path: '/health/ready',
      responses: {
        200: { description: 'ready' },
        503: { description: 'not ready' },
      },
      tags: ['health'],
    }),
    async (c) => {
      try {
        await prisma.$queryRaw`SELECT 1`;
        return c.json({ status: 'ready', timestamp: new Date().toISOString() });
      } catch {
        return c.json({ status: 'not_ready', timestamp: new Date().toISOString() }, 503);
      }
    },
  );

  return router;
};
