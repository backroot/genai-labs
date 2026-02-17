import type { ModelPreset } from '@/types/chat';

interface Props {
  selected?: ModelPreset;
  models: ModelPreset[];
  onSelect: (modelId: string) => void;
  onChangeParams: (patch: Partial<ModelPreset>) => void;
}

export const ModelSettings = ({ selected, models, onSelect, onChangeParams }: Props) => {
  return (
    <div className="rounded-lg border border-black/10 bg-white p-3">
      <h3 className="font-semibold">モデル設定</h3>
      <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-4">
        <select className="rounded border p-2 text-sm" value={selected?.id} onChange={(e) => onSelect(e.target.value)}>
          {models.map((model) => (
            <option key={model.id} value={model.id}>
              {model.name} ({model.provider})
            </option>
          ))}
        </select>
        <input
          className="rounded border p-2 text-sm"
          type="number"
          step="0.1"
          value={selected?.temperature ?? 0.7}
          onChange={(e) => onChangeParams({ temperature: Number(e.target.value) })}
        />
        <input
          className="rounded border p-2 text-sm"
          type="number"
          step="0.1"
          value={selected?.topP ?? 1}
          onChange={(e) => onChangeParams({ topP: Number(e.target.value) })}
        />
        <input
          className="rounded border p-2 text-sm"
          type="number"
          value={selected?.maxTokens ?? 2048}
          onChange={(e) => onChangeParams({ maxTokens: Number(e.target.value) })}
        />
      </div>
    </div>
  );
};
