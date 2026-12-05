import { FlaskConical } from 'lucide-react';
import { BENCHMARK_PRESETS } from './presets';

export default function PresetBar({
  onSelect,
  disabled,
  presets = BENCHMARK_PRESETS,
  title,
}) {
  const gridCls = presets.length >= 4
    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-1'
    : 'grid-cols-1 sm:grid-cols-3 lg:grid-cols-1';

  return (
    <div className="preset-library w-full">
      <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <span className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-stone">
          <FlaskConical size={14} className="text-accent" />
          {title || 'Explore a reference pairing'}
        </span>

      </div>

      <div className={`preset-options grid ${gridCls} gap-2`}>
        {presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(preset.drug, preset.food)}
            className="group cursor-pointer rounded-md border border-bg-border bg-bg-subtle px-3 py-1.5 text-left transition-all hover:border-accent/40 hover:bg-bg-elevated disabled:opacity-50"
          >
            <div className="flex flex-col items-start gap-2">
              <span className="text-sm font-medium text-ink transition-colors group-hover:text-accent-light">
                {preset.label}
              </span>
              <span className={`whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase ${preset.badgeColor}`}>
                Ref: {preset.expected}
              </span>
            </div>

          </button>
        ))}
      </div>
    </div>
  );
}
