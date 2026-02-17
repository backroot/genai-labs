import type { LlmChunk, LlmProvider } from '../../domain/services/llm-provider';
import { createLangChainMessages } from './langchain-adapter';

/**
 * LiteLLM API クライアント
 */
export class LiteLlmProvider implements LlmProvider {
  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
  ) {}

  public async *stream(input: {
    prompt: string;
    systemPrompt?: string;
    model: string;
    provider: string;
    version: string;
    temperature: number;
    topP: number;
    maxTokens: number;
  }): AsyncGenerator<LlmChunk> {
    const modelId = `${input.provider}/${input.model}:${input.version}`;
    const messages = createLangChainMessages(input.prompt, input.systemPrompt).map((message) => ({
      role: message._getType() === 'system' ? 'system' : 'user',
      content: String(message.content),
    }));

    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: modelId,
        stream: true,
        temperature: input.temperature,
        top_p: input.topP,
        max_tokens: input.maxTokens,
        messages,
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`LiteLLM error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const result = await reader.read();
      if (result.done) break;

      const chunk = decoder.decode(result.value, { stream: true });
      for (const line of chunk.split('\n')) {
        if (!line.startsWith('data: ') || line.includes('[DONE]')) continue;
        const payload = line.replace('data: ', '');
        try {
          const parsed = JSON.parse(payload);
          const text = parsed?.choices?.[0]?.delta?.content;
          if (text) yield { text };
        } catch {
          // ignore partial fragments
        }
      }
    }
  }
}
