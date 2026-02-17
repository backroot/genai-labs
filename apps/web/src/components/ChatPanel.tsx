import { useEffect, useMemo, useState } from 'react';
import { PencilLine, RotateCcw, Send } from 'lucide-react';
import { MarkdownMessage } from './MarkdownMessage';
import type { ChatMessage, ModelPreset } from '@/types/chat';
import { streamChat } from '@/lib/api';

interface Props {
  side: 'left' | 'right';
  model: ModelPreset;
  systemPrompt: string;
  tags: string[];
  initialMessages?: ChatMessage[];
  onConversation: (conversationId: string) => void;
  quickPrompt?: string;
}

export const ChatPanel = ({ side, model, systemPrompt, tags, initialMessages = [], onConversation, quickPrompt }: Props) => {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [attachments, setAttachments] = useState<Array<{ name: string; content: string }>>([]);

  const canRegenerate = useMemo(
    () => [...messages].reverse().find((message) => message.role === 'user')?.content,
    [messages],
  );

  useEffect(() => {
    if (quickPrompt) setInput(quickPrompt);
  }, [quickPrompt]);

  const sendPrompt = async (prompt: string) => {
    const enrichedPrompt =
      attachments.length > 0
        ? `${prompt}\n\n[Attached Files]\n${attachments.map((a) => `- ${a.name}\n${a.content}`).join('\n')}`
        : prompt;
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: prompt };
    const assistantId = crypto.randomUUID();
    setMessages((prev) => [...prev, userMessage, { id: assistantId, role: 'assistant', content: '' }]);
    setInput('');
    setStreaming(true);

    await streamChat(
      {
        conversationId,
        panel: side,
        prompt: enrichedPrompt,
        systemPrompt,
        model: {
          provider: model.provider,
          model: model.model,
          version: model.version,
          temperature: model.temperature,
          topP: model.topP,
          maxTokens: model.maxTokens,
        },
        tags,
      },
      {
        onMeta: (meta) => {
          const newConversationId = String(meta.conversationId ?? '');
          if (newConversationId) {
            setConversationId(newConversationId);
            onConversation(newConversationId);
          }
        },
        onChunk: (text) => {
          setMessages((prev) => prev.map((message) => (message.id === assistantId ? { ...message, content: message.content + text } : message)));
        },
        onDone: (meta) => {
          setMessages((prev) =>
            prev.map((message) =>
              message.id === assistantId
                ? {
                    ...message,
                    responseTimeMs: Number(meta.responseTimeMs ?? 0),
                    inputTokens: Number(meta.usage && (meta.usage as { inputTokens?: number }).inputTokens),
                    outputTokens: Number(meta.usage && (meta.usage as { outputTokens?: number }).outputTokens),
                  }
                : message,
            ),
          );
          setStreaming(false);
          setAttachments([]);
        },
        onError: (errorMessage) => {
          setMessages((prev) => prev.map((message) => (message.id === assistantId ? { ...message, content: `${message.content}\n\n[Error] ${errorMessage}` } : message)));
          setStreaming(false);
        },
      },
    );
  };

  return (
    <section className="flex h-[calc(100vh-180px)] flex-col rounded-xl border border-black/10 bg-white/80 p-3">
      <div className="mb-3 flex items-center justify-between border-b pb-2">
        <h3 className="font-semibold uppercase tracking-wider text-muted">{side} panel</h3>
        <button type="button" className="rounded border px-2 py-1 text-xs" disabled={!canRegenerate || streaming} onClick={() => canRegenerate && void sendPrompt(canRegenerate)}>
          <RotateCcw size={13} className="inline" /> Regenerate
        </button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto">
        {messages.map((message) => (
          <div key={message.id} className={message.role === 'user' ? 'ml-6 rounded-lg bg-black/5 p-2' : 'mr-6 rounded-lg bg-orange-50 p-2'}>
            <div className="mb-1 flex items-center justify-between text-xs text-muted">
              <span>{message.role}</span>
              {message.role === 'user' && (
                <button type="button" onClick={() => setEditingMessageId(message.id)}>
                  <PencilLine size={13} />
                </button>
              )}
            </div>
            {editingMessageId === message.id ? (
              <div className="space-y-1">
                <textarea className="w-full rounded border p-2 text-sm" value={message.content} onChange={(e) => setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, content: e.target.value } : m)))} />
                <button
                  type="button"
                  className="rounded bg-accent px-2 py-1 text-xs text-white"
                  onClick={() => {
                    const edited = messages.find((m) => m.id === message.id)?.content;
                    setEditingMessageId(null);
                    if (edited) void sendPrompt(edited);
                  }}
                >
                  再送信
                </button>
              </div>
            ) : (
              <MarkdownMessage content={message.content} />
            )}
            {(message.responseTimeMs || message.outputTokens) && (
              <p className="mt-1 text-xs text-muted">{message.responseTimeMs ?? 0} ms / in {message.inputTokens ?? 0} / out {message.outputTokens ?? 0} tokens</p>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <textarea
          className="h-20 flex-1 rounded-lg border border-black/20 bg-white p-2 text-sm"
          placeholder="Prompt..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="button" className="rounded-lg bg-accent px-4 py-2 text-white" disabled={streaming || !input.trim()} onClick={() => void sendPrompt(input)}>
          <Send size={16} />
        </button>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-muted">
        <input
          type="file"
          multiple
          accept=".txt,.md,.pdf,image/*"
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? []);
            const loaded = await Promise.all(
              files.map(
                async (file): Promise<{ name: string; content: string }> => ({
                  name: file.name,
                  content:
                    file.type.startsWith('text/') || file.name.endsWith('.md')
                      ? await file.text()
                      : `[binary file omitted: ${file.type || 'unknown'}]`,
                }),
              ),
            );
            setAttachments(loaded);
          }}
        />
        {attachments.length > 0 && <span>{attachments.length} 件の添付</span>}
      </div>
    </section>
  );
};
