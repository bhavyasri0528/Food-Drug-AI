export default function Tabs({ tabs, value, onChange, ariaLabel = 'Sections', className = '' }) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`grid grid-cols-2 gap-1 rounded-lg border border-bg-border bg-bg-surface p-1 sm:flex sm:flex-wrap ${className}`}
    >
      {tabs.map(({ id, label, icon: Icon }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(id)}
            className={`inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-2 text-xs font-medium transition-colors btn-press cursor-pointer sm:gap-2 sm:px-3 sm:text-sm ${
              active
                ? 'border-accent/40 bg-accent/15 text-ink'
                : 'border-transparent text-stone-light hover:bg-white/5 hover:text-ink'
            }`}
          >
            {Icon ? <Icon size={15} /> : null}
            {label}
          </button>
        );
      })}
    </div>
  );
}
