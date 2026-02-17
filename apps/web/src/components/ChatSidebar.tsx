import { Download, Pencil, Trash2 } from 'lucide-react';
import type { Conversation } from '@/types/chat';

interface Props {
  conversations: Conversation[];
  currentId?: string;
  onSelect: (id: string) => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
  onExport: (id: string, format: 'json' | 'markdown') => void;
}

export const ChatSidebar = ({ conversations, currentId, onSelect, onRename, onDelete, onExport }: Props) => {
  return (
    <aside className="w-full border-b border-black/10 bg-white/60 p-4 backdrop-blur md:w-80 md:border-b-0 md:border-r">
      <h2 className="text-lg font-bold">会話履歴</h2>
      <div className="mt-3 space-y-2">
        {conversations.map((conversation) => (
          <div
            key={conversation.id}
            className={`rounded-lg border p-3 ${currentId === conversation.id ? 'border-accent bg-orange-50' : 'border-black/10 bg-white'}`}
          >
            <button type="button" className="w-full text-left text-sm font-semibold" onClick={() => onSelect(conversation.id)}>
              {conversation.title}
            </button>
            <div className="mt-2 flex items-center gap-2 text-xs">
              <button type="button" onClick={() => onRename(conversation.id)}>
                <Pencil size={14} />
              </button>
              <button type="button" onClick={() => onDelete(conversation.id)}>
                <Trash2 size={14} />
              </button>
              <button type="button" onClick={() => onExport(conversation.id, 'json')}>
                <Download size={14} /> JSON
              </button>
              <button type="button" onClick={() => onExport(conversation.id, 'markdown')}>
                <Download size={14} /> MD
              </button>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
};
