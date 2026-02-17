export type Role = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  responseTimeMs?: number;
  inputTokens?: number;
  outputTokens?: number;
}

export interface Conversation {
  id: string;
  title: string;
  tags: string[];
  messages: ChatMessage[];
  updatedAt: string;
}

export interface ModelPreset {
  id: string;
  name: string;
  provider: string;
  model: string;
  version: string;
  temperature: number;
  topP: number;
  maxTokens: number;
}

export interface PromptTemplate {
  id: string;
  name: string;
  content: string;
  tags: string[];
}
