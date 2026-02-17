import type { ChatInput, ChatOutput } from '../../domain/entities/chat';
import type { ChatRepository } from '../../domain/repositories/chat-repository';
import { prisma } from './prisma';

/**
 * Prisma によるチャット永続化実装
 */
export class PrismaChatRepository implements ChatRepository {
  public async saveUserMessage(input: ChatInput): Promise<{ conversationId: string; messageId: string }> {
    const conversation =
      input.conversationId &&
      (await prisma.conversation.findUnique({
        where: { id: input.conversationId },
      }));

    const ensuredConversation =
      conversation ??
      (await prisma.conversation.create({
        data: {
          tenantId: input.tenantId,
          userId: input.userId,
          title: input.prompt.slice(0, 60),
          systemPrompt: input.systemPrompt,
          tags: input.tags,
        },
      }));

    const message = await prisma.message.create({
      data: {
        conversationId: ensuredConversation.id,
        role: 'user',
        content: input.prompt,
        modelProvider: input.model.provider,
        modelName: input.model.model,
        modelVersion: input.model.version,
      },
    });

    return { conversationId: ensuredConversation.id, messageId: message.id };
  }

  public async saveAssistantMessage(args: {
    conversationId: string;
    content: string;
    modelProvider: string;
    modelName: string;
    modelVersion: string;
    inputTokens: number;
    outputTokens: number;
    responseTimeMs: number;
    streamingStatus?: string;
  }): Promise<ChatOutput> {
    const message = await prisma.message.create({
      data: {
        conversationId: args.conversationId,
        role: 'assistant',
        content: args.content,
        modelProvider: args.modelProvider,
        modelName: args.modelName,
        modelVersion: args.modelVersion,
        inputTokens: args.inputTokens,
        outputTokens: args.outputTokens,
        responseTimeMs: args.responseTimeMs,
        streamingStatus: args.streamingStatus ?? 'completed',
      },
    });

    return {
      conversationId: args.conversationId,
      messageId: message.id,
      answer: args.content,
      responseTimeMs: args.responseTimeMs,
      usage: {
        inputTokens: args.inputTokens,
        outputTokens: args.outputTokens,
      },
    };
  }

  public async listConversations(tenantId: string, userId: string): Promise<unknown[]> {
    return prisma.conversation.findMany({
      where: { tenantId, userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  public async renameConversation(conversationId: string, title: string): Promise<void> {
    await prisma.conversation.update({ where: { id: conversationId }, data: { title } });
  }

  public async deleteConversation(conversationId: string): Promise<void> {
    await prisma.conversation.delete({ where: { id: conversationId } });
  }
}
