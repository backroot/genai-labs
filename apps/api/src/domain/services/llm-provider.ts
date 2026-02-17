/**
 * LLM チャンク
 */
export interface LlmChunk {
  text: string;
}

/**
 * LLM 生成結果
 */
export interface LlmResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

/**
 * LLM 呼び出しポート
 */
export interface LlmProvider {
  stream(input: {
    prompt: string;
    systemPrompt?: string;
    model: string;
    provider: string;
    version: string;
    temperature: number;
    topP: number;
    maxTokens: number;
  }): AsyncGenerator<LlmChunk>;
}
