import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { prisma } from '../../infrastructure/db/prisma';
import type { AppEnv } from '../app-context';
import { getAuth } from '../context-helpers';

/**
 * モデル設定ルーター
 */
export const createModelRouter = () => {
  const router = new OpenAPIHono<AppEnv>();

  router.openapi(
    createRoute({
      method: 'get',
      path: '/models',
      responses: { 200: { description: 'models', content: { 'application/json': { schema: z.array(z.any()) } } } },
      tags: ['models'],
    }),
    async (c) => {
      const auth = getAuth(c);
      const rows = await prisma.modelPreset.findMany({ where: { tenantId: auth.tenantId, enabled: true } });
      return c.json(rows);
    },
  );

  router.openapi(
    createRoute({
      method: 'post',
      path: '/models',
      request: {
        body: {
          content: {
            'application/json': {
              schema: z.object({
                name: z.string(),
                provider: z.string(),
                model: z.string(),
                version: z.string(),
                temperature: z.number().min(0).max(2),
                topP: z.number().min(0).max(1),
                maxTokens: z.number().int().positive(),
                fallbackOrder: z.array(z.string()),
              }),
            },
          },
        },
      },
      responses: { 201: { description: 'created', content: { 'application/json': { schema: z.any() } } } },
      tags: ['models'],
    }),
    async (c) => {
      const auth = getAuth(c);
      const body = c.req.valid('json');
      const created = await prisma.modelPreset.create({
        data: {
          ...body,
          tenantId: auth.tenantId,
          fallbackOrder: body.fallbackOrder,
        },
      });
      return c.json(created, 201);
    },
  );

  return router;
};
