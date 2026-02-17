import { serve } from '@hono/node-server';
import { createApp } from './app';
import { logger } from './infrastructure/logger/logger';
import { prisma } from './infrastructure/db/prisma';

const { app, env } = createApp();

const server = serve({ fetch: app.fetch, port: env.port }, (info) => {
  logger.info({ port: info.port }, 'API server started');
});

const shutdown = async (signal: string) => {
  logger.info({ signal }, 'Graceful shutdown started');
  server.close();
  await prisma.$disconnect();
  logger.info('Graceful shutdown completed');
  process.exit(0);
};

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
