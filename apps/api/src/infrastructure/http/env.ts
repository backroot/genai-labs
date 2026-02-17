/**
 * アプリケーション環境変数
 */
export interface Env {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  redisUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigin: string;
  liteLlmBaseUrl: string;
  liteLlmApiKey: string;
}

/**
 * 必須環境変数を読み込む
 */
export const loadEnv = (): Env => {
  const required = [
    'DATABASE_URL',
    'REDIS_URL',
    'JWT_SECRET',
    'LITELLM_BASE_URL',
    'LITELLM_API_KEY',
  ] as const;

  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`Missing env: ${key}`);
    }
  }

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: Number(process.env.API_PORT ?? 8787),
    databaseUrl: process.env.DATABASE_URL!,
    redisUrl: process.env.REDIS_URL!,
    jwtSecret: process.env.JWT_SECRET!,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    liteLlmBaseUrl: process.env.LITELLM_BASE_URL!,
    liteLlmApiKey: process.env.LITELLM_API_KEY!,
  };
};
