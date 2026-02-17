import { OpenAPIHono } from '@hono/zod-openapi';
import { streamSSE } from 'hono/streaming';
import { chatRequestSchema, streamChatRoute } from '../schemas/chat';
import type { ChatUseCase } from '../../application/usecases/chat-usecase';
import { toErrorResponse } from '../middleware/error-handler';
import type { AppEnv } from '../app-context';
import { getAuth } from '../context-helpers';

/**
 * チャットルーター
 */
export const createChatRouter = (useCase: ChatUseCase) => {
  const router = new OpenAPIHono<AppEnv>();

  router.openapi(streamChatRoute, async (c) => {
    const parsed = chatRequestSchema.safeParse(await c.req.json());
    if (!parsed.success) {
      return toErrorResponse(c, 'BAD_REQUEST', parsed.error.message, 400);
    }

    const auth = getAuth(c);

    return streamSSE(c, async (stream) => {
      for await (const event of useCase.streamChat({
        ...parsed.data,
        userId: auth.sub,
        tenantId: auth.tenantId,
      })) {
        await stream.writeSSE({
          event: event.type,
          data: JSON.stringify(event.type === 'chunk' ? { text: event.value } : event.meta ?? { message: event.value }),
        });
      }
    });
  });

  return router;
};
