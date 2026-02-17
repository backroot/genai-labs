import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { signJwt } from '../../infrastructure/auth/jwt';
import { prisma } from '../../infrastructure/db/prisma';
import type { AppEnv } from '../app-context';

/**
 * OAuth2 コールバック結果から JWT を発行する
 * 実運用では各 IdP とのコード交換を追加実装する
 */
export const createAuthRouter = (jwtSecret: string, jwtExpiresIn: string) => {
  const router = new OpenAPIHono<AppEnv>();

  router.openapi(
    createRoute({
      method: 'post',
      path: '/auth/oauth/callback',
      request: {
        body: {
          content: {
            'application/json': {
              schema: z.object({
                provider: z.enum(['google', 'github', 'microsoft']),
                providerSub: z.string(),
                email: z.string().email(),
                name: z.string().optional(),
              }),
            },
          },
        },
      },
      responses: {
        200: {
          description: 'jwt',
          content: {
            'application/json': { schema: z.object({ accessToken: z.string(), tokenType: z.literal('Bearer') }) },
          },
        },
      },
      tags: ['auth'],
    }),
    async (c) => {
      const payload = c.req.valid('json');

      const user = await prisma.user.upsert({
        where: { provider_providerSub: { provider: payload.provider, providerSub: payload.providerSub } },
        update: { email: payload.email, name: payload.name },
        create: {
          email: payload.email,
          name: payload.name,
          provider: payload.provider,
          providerSub: payload.providerSub,
          role: 'viewer',
        },
      });

      const accessToken = await signJwt(
        {
          sub: user.id,
          email: user.email,
          role: user.role,
          tenantId: 'default',
        },
        jwtSecret,
        jwtExpiresIn,
      );

      return c.json({ accessToken, tokenType: 'Bearer' as const }, 200);
    },
  );

  return router;
};
