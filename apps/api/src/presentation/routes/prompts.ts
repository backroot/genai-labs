import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { prisma } from '../../infrastructure/db/prisma';
import type { AppEnv } from '../app-context';
import { getAuth } from '../context-helpers';

/**
 * プロンプトテンプレート管理ルーター
 */
export const createPromptRouter = () => {
  const router = new OpenAPIHono<AppEnv>();

  router.openapi(
    createRoute({
      method: 'get',
      path: '/prompts',
      responses: { 200: { description: 'prompt templates', content: { 'application/json': { schema: z.array(z.any()) } } } },
      tags: ['prompts'],
    }),
    async (c) => {
      const auth = getAuth(c);
      const rows = await prisma.promptTemplate.findMany({ where: { tenantId: auth.tenantId, userId: auth.sub } });
      return c.json(rows);
    },
  );

  router.openapi(
    createRoute({
      method: 'post',
      path: '/prompts',
      request: {
        body: {
          content: {
            'application/json': {
              schema: z.object({ name: z.string(), content: z.string(), tags: z.array(z.string()).default([]) }),
            },
          },
        },
      },
      responses: { 201: { description: 'created', content: { 'application/json': { schema: z.any() } } } },
      tags: ['prompts'],
    }),
    async (c) => {
      const auth = getAuth(c);
      const body = c.req.valid('json');
      const created = await prisma.promptTemplate.create({
        data: { tenantId: auth.tenantId, userId: auth.sub, ...body },
      });
      return c.json(created, 201);
    },
  );

  return router;
};
