import { createRoute, z } from '@hono/zod-openapi';

export const chatRequestSchema = z.object({
  conversationId: z.string().uuid().optional(),
  panel: z.enum(['left', 'right']),
  prompt: z.string().min(1),
  systemPrompt: z.string().optional(),
  model: z.object({
    provider: z.string(),
    model: z.string(),
    version: z.string(),
    temperature: z.number().min(0).max(2),
    topP: z.number().min(0).max(1),
    maxTokens: z.number().int().positive(),
  }),
  tags: z.array(z.string()).default([]),
});

export const streamChatRoute = createRoute({
  method: 'post',
  path: '/chat/stream',
  request: {
    body: {
      content: {
        'application/json': {
          schema: chatRequestSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Server-Sent Events stream',
      content: {
        'text/event-stream': {
          schema: z.string(),
        },
      },
    },
    400: {
      description: 'Bad request',
      content: {
        'application/json': {
          schema: z.object({
            code: z.string(),
            message: z.string(),
            requestId: z.string(),
            timestamp: z.string(),
          }),
        },
      },
    },
  },
  tags: ['chat'],
});
