import { ALargeSmall, CaseSensitive, Type } from 'lucide-react';

const SIZES = [
  { id: 'compact', label: 'Compact', icon: CaseSensitive, hint: '15px' },
  { id: 'medium', label: 'Medium', icon: Type, hint: '16px' },
  { id: 'comfortable', label: 'Large', icon: ALargeSmall, hint: '17.5px' },
];

export default function TextSizeControl({ value, onChange }) {
  return (
    <div
      className="inline-flex items-center gap-1 rounded-lg border border-bg-border bg-bg-surface p-1"
      role="group"
      aria-label="Text size"
      title="Adjust interface text size"
    >
      {SIZES.map(({ id, label, icon: Icon, hint }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-pressed={active}
            title={`${label} (${hint})`}
            className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              active
                ? 'border-accent/40 bg-accent/15 text-ink'
                : 'border-transparent text-stone hover:bg-white/5 hover:text-ink'
            }`}
          >
            <Icon size={14} />
            <span className="hidden md:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
