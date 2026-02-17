import pino from 'pino';

/**
 * 構造化ロガー
 */
export const logger = pino({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  redact: {
    paths: ['req.headers.authorization', 'apiKey', 'token', 'password', '*.secret'],
    censor: '[REDACTED]',
  },
});
