import type { ChatInput, ChatOutput } from '../entities/chat';

/**
 * 会話データ永続化ポート
 */
export interface ChatRepository {
  saveUserMessage(input: ChatInput): Promise<{ conversationId: string; messageId: string }>;
  saveAssistantMessage(args: {
    conversationId: string;
    content: string;
    modelProvider: string;
    modelName: string;
    modelVersion: string;
    inputTokens: number;
    outputTokens: number;
    responseTimeMs: number;
    streamingStatus?: string;
  }): Promise<ChatOutput>;
  listConversations(tenantId: string, userId: string): Promise<unknown[]>;
  renameConversation(conversationId: string, title: string): Promise<void>;
  deleteConversation(conversationId: string): Promise<void>;
}
