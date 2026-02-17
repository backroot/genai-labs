import { useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ChatPanel } from '@/components/ChatPanel';
import { ChatSidebar } from '@/components/ChatSidebar';
import { ModelSettings } from '@/components/ModelSettings';
import { PromptManager } from '@/components/PromptManager';
import { Button } from '@/components/ui/button';
import { api, setToken } from '@/lib/api';
import { useOffline } from '@/hooks/useOffline';
import type { Conversation, ModelPreset, PromptTemplate } from '@/types/chat';

const defaultModel: ModelPreset = {
  id: 'default-openai',
  name: 'GPT (default)',
  provider: 'openai',
  model: 'gpt-4o-mini',
  version: 'latest',
  temperature: 0.7,
  topP: 1,
  maxTokens: 2048,
};

export const App = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [prompts, setPrompts] = useState<PromptTemplate[]>([]);
  const [models, setModels] = useState<ModelPreset[]>([defaultModel]);
  const [leftModelId, setLeftModelId] = useState(defaultModel.id);
  const [rightModelId, setRightModelId] = useState(defaultModel.id);
  const [systemPrompt, setSystemPrompt] = useState('あなたは正確に回答するアシスタントです。');
  const [tagText, setTagText] = useState('');
  const [selectedConversationId, setSelectedConversationId] = useState<string>();
  const [quickPrompt, setQuickPrompt] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const isOffline = useOffline();

  const selectedConversation = conversations.find((conversation) => conversation.id === selectedConversationId);

  const leftModel = useMemo(() => models.find((model) => model.id === leftModelId) ?? defaultModel, [models, leftModelId]);
  const rightModel = useMemo(() => models.find((model) => model.id === rightModelId) ?? defaultModel, [models, rightModelId]);

  const tags = useMemo(() => tagText.split(',').map((tag) => tag.trim()).filter(Boolean), [tagText]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const login = await fetch('/api/v1/auth/oauth/callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'github',
            providerSub: 'local-dev-user',
            email: 'local@example.com',
            name: 'Local Dev User',
          }),
        });
        const token = (await login.json()) as { accessToken: string };
        setToken(token.accessToken);
        setAuthReady(true);
      } catch {
        setAuthReady(false);
      }
    };

    void bootstrap();
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void (async () => {
      const [conversationRows, promptRows, modelRows] = await Promise.all([
        api.listConversations(),
        api.listPrompts(),
        api.listModels().catch(() => [defaultModel]),
      ]);
      setConversations(conversationRows);
      setPrompts(promptRows);
      if (modelRows.length > 0) setModels(modelRows);
    })();
  }, [authReady]);

  if (!authReady) {
    return <main className="grid h-screen place-items-center">API 接続待機中...</main>;
  }

  return (
    <main className="flex min-h-screen flex-col md:flex-row">
      <ChatSidebar
        conversations={conversations}
        currentId={selectedConversationId}
        onSelect={(id) => setSelectedConversationId(id)}
        onRename={async (id) => {
          const title = prompt('新しい会話名を入力してください');
          if (!title) return;
          await api.renameConversation(id, title);
          setConversations((prev) => prev.map((conversation) => (conversation.id === id ? { ...conversation, title } : conversation)));
        }}
        onDelete={async (id) => {
          await api.deleteConversation(id);
          setConversations((prev) => prev.filter((conversation) => conversation.id !== id));
          if (selectedConversationId === id) setSelectedConversationId(undefined);
        }}
        onExport={async (id, format) => {
          const data = await api.exportConversation(id, format);
          const blob = new Blob([data], { type: format === 'json' ? 'application/json' : 'text/markdown' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `conversation-${id}.${format === 'json' ? 'json' : 'md'}`;
          a.click();
          URL.revokeObjectURL(url);
        }}
      />

      <div className="flex-1 space-y-3 p-4">
        {isOffline && <div className="rounded-lg border border-amber-400 bg-amber-50 px-3 py-2 text-sm">オフラインです。接続復帰後に再開してください。</div>}

        <div className="grid gap-3">
          <PromptManager
            prompts={prompts}
            onSelect={setQuickPrompt}
            onCreate={async (input) => {
              const created = await api.createPrompt(input);
              setPrompts((prev) => [created, ...prev]);
            }}
          />

          <ModelSettings
            selected={leftModel}
            models={models}
            onSelect={setLeftModelId}
            onChangeParams={(patch) => setModels((prev) => prev.map((model) => (model.id === leftModel.id ? { ...model, ...patch } : model)))}
          />
          <div className="rounded-lg border border-black/10 bg-white p-3">
            <h3 className="font-semibold">右パネルモデル</h3>
            <select className="mt-2 rounded border p-2 text-sm" value={rightModelId} onChange={(e) => setRightModelId(e.target.value)}>
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} ({model.provider})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2 rounded-lg border border-black/10 bg-white p-3 md:grid-cols-[1fr_1fr_auto]">
            <textarea className="rounded border p-2 text-sm" value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} placeholder="システムプロンプト" />
            <input className="rounded border p-2 text-sm" value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder="タグ (例: eval,a/b,fallback:anthropic)" />
            <Button variant="outline" onClick={() => setQuickPrompt('')}>クリア</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <ErrorBoundary name="左パネル">
            <ChatPanel
              side="left"
              model={leftModel}
              systemPrompt={systemPrompt}
              tags={tags}
              initialMessages={selectedConversation?.messages ?? []}
              onConversation={(id) => setSelectedConversationId(id)}
              quickPrompt={quickPrompt}
            />
          </ErrorBoundary>

          <ErrorBoundary name="右パネル">
            <ChatPanel
              side="right"
              model={rightModel}
              systemPrompt={systemPrompt}
              tags={tags}
              initialMessages={selectedConversation?.messages ?? []}
              onConversation={(id) => setSelectedConversationId(id)}
              quickPrompt={quickPrompt}
            />
          </ErrorBoundary>
        </div>

        {quickPrompt && (
          <div className="rounded-lg border border-accent bg-orange-50 p-3 text-sm">
            クイックプロンプト選択中: {quickPrompt}
          </div>
        )}
      </div>
    </main>
  );
};
