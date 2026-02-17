import { z } from 'zod';

/** 統一 API エラーレスポンス */
export const errorResponseSchema = z.object({
  code: z.string(),
  message: z.string(),
  requestId: z.string(),
  timestamp: z.string(),
});

/** RBAC ロール */
export const roleSchema = z.enum(['admin', 'editor', 'viewer']);

/** モデル設定 */
export const modelConfigSchema = z.object({
  provider: z.string(),
  model: z.string(),
  version: z.string(),
  temperature: z.number().min(0).max(2),
  topP: z.number().min(0).max(1),
  maxTokens: z.number().int().positive(),
});

/** チャット送信 */
export const chatRequestSchema = z.object({
  conversationId: z.string().uuid().optional(),
  panel: z.enum(['left', 'right']),
  prompt: z.string().min(1),
  systemPrompt: z.string().optional(),
  model: modelConfigSchema,
  tags: z.array(z.string()).default([]),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
export type Role = z.infer<typeof roleSchema>;
export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type ModelConfig = z.infer<typeof modelConfigSchema>;
