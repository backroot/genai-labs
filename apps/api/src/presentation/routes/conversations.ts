import { OpenAPIHono, z, createRoute } from '@hono/zod-openapi';
import type { ChatRepository } from '../../domain/repositories/chat-repository';
import { prisma } from '../../infrastructure/db/prisma';
import type { AppEnv } from '../app-context';
import { getAuth } from '../context-helpers';

/**
 * 会話管理ルーター
 */
export const createConversationRouter = (repository: ChatRepository) => {
  const router = new OpenAPIHono<AppEnv>();

  router.openapi(
    createRoute({
      method: 'get',
      path: '/conversations',
      responses: { 200: { description: 'conversations', content: { 'application/json': { schema: z.array(z.any()) } } } },
      tags: ['conversations'],
    }),
    async (c) => {
      const auth = getAuth(c);
      const list = await repository.listConversations(auth.tenantId, auth.sub);
      return c.json(list);
    },
  );

  router.openapi(
    createRoute({
      method: 'patch',
      path: '/conversations/{id}',
      request: {
        params: z.object({ id: z.string().uuid() }),
        body: {
          content: {
            'application/json': { schema: z.object({ title: z.string().min(1).max(200) }) },
          },
        },
      },
      responses: { 204: { description: 'renamed' } },
      tags: ['conversations'],
    }),
    async (c) => {
      const { id } = c.req.valid('param');
      const { title } = c.req.valid('json');
      await repository.renameConversation(id, title);
      return c.body(null, 204);
    },
  );

  router.openapi(
    createRoute({
      method: 'delete',
      path: '/conversations/{id}',
      request: { params: z.object({ id: z.string().uuid() }) },
      responses: { 204: { description: 'deleted' } },
      tags: ['conversations'],
    }),
    async (c) => {
      const { id } = c.req.valid('param');
      await repository.deleteConversation(id);
      return c.body(null, 204);
    },
  );

  router.openapi(
    createRoute({
      method: 'get',
      path: '/conversations/{id}/export',
      request: {
        params: z.object({ id: z.string().uuid() }),
        query: z.object({ format: z.enum(['json', 'markdown']) }),
      },
      responses: {
        200: {
          description: 'exported',
          content: {
            'application/json': { schema: z.any() },
            'text/plain': { schema: z.string() },
          },
        },
        404: { description: 'not found' },
      },
      tags: ['conversations'],
    }),
    async (c) => {
      const { id } = c.req.valid('param');
      const { format } = c.req.valid('query');

      const conversation = await prisma.conversation.findUnique({
        where: { id },
        include: { messages: { orderBy: { createdAt: 'asc' } } },
      });

      if (!conversation) return c.notFound();

      if (format === 'json') {
        return c.json(conversation);
      }

      const markdown = [
        `# ${conversation.title}`,
        '',
        ...conversation.messages.map((m: { role: string; content: string }) => `## ${m.role}\n\n${m.content}`),
      ].join('\n');

      return c.text(markdown);
    },
  );

  return router;
};
