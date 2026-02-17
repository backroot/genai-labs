import type { ChatInput } from '../../domain/entities/chat';
import type { ChatRepository } from '../../domain/repositories/chat-repository';
import type { LlmProvider } from '../../domain/services/llm-provider';
import { CircuitBreaker } from '../../infrastructure/resilience/circuit-breaker';

/**
 * チャット実行ユースケース
 */
export class ChatUseCase {
  private readonly circuitBreaker = new CircuitBreaker();

  constructor(
    private readonly repository: ChatRepository,
    private readonly providers: Record<string, LlmProvider>,
  ) {}

  public async *streamChat(input: ChatInput): AsyncGenerator<{
    type: 'chunk' | 'done' | 'meta' | 'error';
    value?: string;
    meta?: Record<string, unknown>;
  }> {
    const providerOrder = [
      input.model.provider,
      ...input.tags
        .filter((t) => t.startsWith('fallback:'))
        .map((t) => t.replace('fallback:', '')),
    ].filter((provider, index, list) => provider && list.indexOf(provider) === index);

    const persisted = await this.repository.saveUserMessage(input);
    yield {
      type: 'meta',
      meta: { conversationId: persisted.conversationId, messageId: persisted.messageId },
    };

    const start = Date.now();

    for (const providerKey of providerOrder) {
      const provider = this.providers[providerKey];
      if (!provider) continue;

      let output = '';
      let lastError: unknown;

      for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
          await this.circuitBreaker.execute(providerKey, async () => Promise.resolve());

          for await (const chunk of provider.stream({
            prompt: input.prompt,
            systemPrompt: input.systemPrompt,
            model: input.model.model,
            provider: providerKey,
            version: input.model.version,
            temperature: input.model.temperature,
            topP: input.model.topP,
            maxTokens: input.model.maxTokens,
          })) {
            output += chunk.text;
            yield { type: 'chunk', value: chunk.text };
          }

          const elapsed = Date.now() - start;
          const saved = await this.repository.saveAssistantMessage({
            conversationId: persisted.conversationId,
            content: output,
            modelProvider: providerKey,
            modelName: input.model.model,
            modelVersion: input.model.version,
            inputTokens: Math.ceil(input.prompt.length / 4),
            outputTokens: Math.ceil(output.length / 4),
            responseTimeMs: elapsed,
          });

          yield { type: 'done', meta: saved as unknown as Record<string, unknown> };
          return;
        } catch (error) {
          lastError = error;
          if (output.length > 0) break;
          if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** (attempt - 1)));
        }
      }

      if (output.length > 0) {
        const elapsed = Date.now() - start;
        await this.repository.saveAssistantMessage({
          conversationId: persisted.conversationId,
          content: output,
          modelProvider: providerKey,
          modelName: input.model.model,
          modelVersion: input.model.version,
          inputTokens: Math.ceil(input.prompt.length / 4),
          outputTokens: Math.ceil(output.length / 4),
          responseTimeMs: elapsed,
          streamingStatus: 'interrupted',
        });
        yield { type: 'error', value: (lastError as Error)?.message ?? 'Streaming interrupted' };
        return;
      }
    }

    yield { type: 'error', value: 'All providers failed' };
  }
}
