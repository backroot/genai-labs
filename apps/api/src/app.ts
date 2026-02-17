import { OpenAPIHono } from '@hono/zod-openapi';
import { cors } from 'hono/cors';
import { swaggerUI } from '@hono/swagger-ui';
import { loadEnv } from './infrastructure/http/env';
import { logger } from './infrastructure/logger/logger';
import { requestIdMiddleware } from './presentation/middleware/request-id';
import { toErrorResponse } from './presentation/middleware/error-handler';
import { authMiddleware } from './presentation/middleware/auth';
import { requireRole } from './presentation/middleware/rbac';
import { createHealthRouter } from './presentation/routes/health';
import { createAuthRouter } from './presentation/routes/auth';
import { createChatRouter } from './presentation/routes/chat';
import { createConversationRouter } from './presentation/routes/conversations';
import { createPromptRouter } from './presentation/routes/prompts';
import { createModelRouter } from './presentation/routes/models';
import { PrismaChatRepository } from './infrastructure/db/prisma-chat-repository';
import { ChatUseCase } from './application/usecases/chat-usecase';
import { LiteLlmProvider } from './infrastructure/ai/litellm-provider';
import { PluginRegistry } from './infrastructure/plugins/plugin-registry';
import type { AppEnv } from './presentation/app-context';
import { getRequestId } from './presentation/context-helpers';

/**
 * Hono アプリを構築する
 */
export const createApp = () => {
  const env = loadEnv();
  const app = new OpenAPIHono<AppEnv>();

  app.use('*', cors({ origin: env.corsOrigin }));
  app.use('*', requestIdMiddleware);
  app.use('*', async (c, next) => {
    const startedAt = Date.now();
    await next();
    logger.info(
      {
        requestId: getRequestId(c),
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        latencyMs: Date.now() - startedAt,
      },
      'request',
    );
  });

  app.notFound((c) => toErrorResponse(c, 'NOT_FOUND', 'Route not found', 404));
  app.onError((error, c) => {
    logger.error({ err: error, requestId: getRequestId(c) }, 'Unhandled error');
    return toErrorResponse(c, 'INTERNAL_SERVER_ERROR', 'Unexpected error', 500);
  });

  app.route('/', createHealthRouter());
  app.route('/api/v1', createAuthRouter(env.jwtSecret, env.jwtExpiresIn));

  app.use('/api/v1/*', authMiddleware(env.jwtSecret));

  const repository = new PrismaChatRepository();
  const chatUseCase = new ChatUseCase(repository, {
    openai: new LiteLlmProvider(env.liteLlmBaseUrl, env.liteLlmApiKey),
    anthropic: new LiteLlmProvider(env.liteLlmBaseUrl, env.liteLlmApiKey),
    google: new LiteLlmProvider(env.liteLlmBaseUrl, env.liteLlmApiKey),
    mistral: new LiteLlmProvider(env.liteLlmBaseUrl, env.liteLlmApiKey),
  });

  app.use('/api/v1/models/*', requireRole(['admin', 'editor']));
  app.route('/api/v1', createChatRouter(chatUseCase));
  app.route('/api/v1', createConversationRouter(repository));
  app.route('/api/v1', createPromptRouter());
  app.route('/api/v1', createModelRouter());

  const pluginRegistry = new PluginRegistry();
  pluginRegistry.apply(app);

  app.doc('/openapi.json', {
    openapi: '3.1.0',
    info: { title: 'GenAI Labo API', version: '0.1.0' },
  });
  app.get('/swagger', swaggerUI({ url: '/openapi.json' }));

  return { app, env };
};
