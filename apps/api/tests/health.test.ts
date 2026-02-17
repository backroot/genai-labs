import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('health', () => {
  it('GET /health should return ok', async () => {
    process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/genai_labo';
    process.env.REDIS_URL ??= 'redis://localhost:6379';
    process.env.JWT_SECRET ??= 'test';
    process.env.LITELLM_BASE_URL ??= 'http://localhost:4000';
    process.env.LITELLM_API_KEY ??= 'test';

    const { app } = createApp();
    const response = await app.request('/health');
    expect(response.status).toBe(200);
  });
});
