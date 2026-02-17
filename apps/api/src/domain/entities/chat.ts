/**
 * チャット入力
 */
export interface ChatInput {
  tenantId: string;
  userId: string;
  conversationId?: string;
  panel: 'left' | 'right';
  prompt: string;
  systemPrompt?: string;
  model: {
    provider: string;
    model: string;
    version: string;
    temperature: number;
    topP: number;
    maxTokens: number;
  };
  tags: string[];
}

/**
 * チャット応答
 */
export interface ChatOutput {
  conversationId: string;
  messageId: string;
  answer: string;
  responseTimeMs: number;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
}
