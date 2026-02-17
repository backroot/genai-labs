import type { Conversation, ModelPreset, PromptTemplate } from '@/types/chat';

const API_BASE = '/api/v1';

const tokenStorageKey = 'genai_labo_token';

export const getToken = () => localStorage.getItem(tokenStorageKey);
export const setToken = (token: string) => localStorage.setItem(tokenStorageKey, token);

const authHeader = () => ({ Authorization: `Bearer ${getToken() ?? ''}` });

export const api = {
  async listConversations(): Promise<Conversation[]> {
    const response = await fetch(`${API_BASE}/conversations`, { headers: authHeader() });
    if (!response.ok) throw new Error('Failed to load conversations');
    return response.json();
  },
  async renameConversation(id: string, title: string): Promise<void> {
    const response = await fetch(`${API_BASE}/conversations/${id}`, {
      method: 'PATCH',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    if (!response.ok) throw new Error('Failed to rename conversation');
  },
  async deleteConversation(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/conversations/${id}`, {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!response.ok) throw new Error('Failed to delete conversation');
  },
  async exportConversation(id: string, format: 'json' | 'markdown'): Promise<string> {
    const response = await fetch(`${API_BASE}/conversations/${id}/export?format=${format}`, {
      headers: authHeader(),
    });
    if (!response.ok) throw new Error('Failed to export conversation');
    return response.text();
  },
  async listPrompts(): Promise<PromptTemplate[]> {
    const response = await fetch(`${API_BASE}/prompts`, { headers: authHeader() });
    if (!response.ok) throw new Error('Failed to load prompts');
    return response.json();
  },
  async createPrompt(input: Omit<PromptTemplate, 'id'>): Promise<PromptTemplate> {
    const response = await fetch(`${API_BASE}/prompts`, {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!response.ok) throw new Error('Failed to create prompt');
    return response.json();
  },
  async listModels(): Promise<ModelPreset[]> {
    const response = await fetch(`${API_BASE}/models`, { headers: authHeader() });
    if (!response.ok) throw new Error('Failed to load models');
    return response.json();
  },
};

export interface StreamChatPayload {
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

/** SSE でストリーミングチャットを受信する */
export const streamChat = async (
  payload: StreamChatPayload,
  handlers: {
    onMeta: (meta: Record<string, unknown>) => void;
    onChunk: (text: string) => void;
    onDone: (meta: Record<string, unknown>) => void;
    onError: (message: string) => void;
  },
): Promise<void> => {
  const response = await fetch(`${API_BASE}/chat/stream`, {
    method: 'POST',
    headers: {
      ...authHeader(),
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok || !response.body) throw new Error('Failed to stream chat');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      const event = frame.split('\n').find((line) => line.startsWith('event:'))?.replace('event: ', '');
      const data = frame.split('\n').find((line) => line.startsWith('data:'))?.replace('data: ', '');
      if (!event || !data) continue;
      const parsed = JSON.parse(data) as Record<string, unknown>;

      if (event === 'meta') handlers.onMeta(parsed);
      if (event === 'chunk') handlers.onChunk(String(parsed.text ?? ''));
      if (event === 'done') handlers.onDone(parsed);
      if (event === 'error') handlers.onError(String(parsed.message ?? 'Unknown error'));
    }
  }
};
