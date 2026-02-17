import { useState } from 'react';
import type { PromptTemplate } from '@/types/chat';

interface Props {
  prompts: PromptTemplate[];
  onCreate: (input: Omit<PromptTemplate, 'id'>) => Promise<void>;
  onSelect: (content: string) => void;
}

export const PromptManager = ({ prompts, onCreate, onSelect }: Props) => {
  const [name, setName] = useState('');
  const [content, setContent] = useState('');

  return (
    <div className="rounded-lg border border-black/10 bg-white p-3">
      <h3 className="font-semibold">プロンプト管理</h3>
      <div className="mt-2 flex gap-2">
        <input className="w-1/3 rounded border p-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} placeholder="名前" />
        <input className="w-2/3 rounded border p-2 text-sm" value={content} onChange={(e) => setContent(e.target.value)} placeholder="テンプレート" />
        <button
          type="button"
          className="rounded bg-accent px-3 py-2 text-sm text-white"
          onClick={async () => {
            await onCreate({ name, content, tags: [] });
            setName('');
            setContent('');
          }}
        >
          追加
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {prompts.map((prompt) => (
          <button key={prompt.id} type="button" className="rounded-full border px-3 py-1 text-xs" onClick={() => onSelect(prompt.content)}>
            {prompt.name}
          </button>
        ))}
      </div>
    </div>
  );
};
