import { History, Trash2, ArrowRight, FlaskConical } from 'lucide-react';
import { Button, Card } from '../ui';

export default function HistoryDrawer({ history, onSelect, onClear, onNewAnalysis }) {
  return (
    <Card as="section" className="mx-auto max-w-5xl p-5 sm:p-8">
      <div className="mb-6 flex flex-col gap-4 border-b border-bg-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-stone">
            <History size={13} className="text-accent" />
            Session audit trail
          </div>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
            Interaction analysis history
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={onClear}
            disabled={!history.length}
          >
            <Trash2 size={13} />
            Clear log
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={onNewAnalysis}>
            <FlaskConical size={13} />
            New run
          </Button>
        </div>
      </div>

      <p className="mb-6 text-sm text-ink-muted">
        Up to 25 pairwise executions are saved in this browser. Select a previous run to reopen its report.
      </p>

      {!history.length ? (
        <div className="rounded-lg border border-dashed border-bg-border p-10 text-center">
          <History size={30} className="mx-auto mb-3 text-stone opacity-60" />
          <h4 className="text-lg font-medium text-ink">No evaluations recorded yet</h4>
          <p className="mt-1 font-mono text-xs text-stone">
            Run a pharmaceutical–dietary pairing to establish session records.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/5 overflow-hidden rounded-lg border border-bg-border bg-bg-subtle">
          {history.map((item, index) => {
            const cls = item.result.interaction?.combined_class;
            const label = item.result.interaction?.class_label || `Class ${cls}`;

            return (
              <button
                key={`${item.id}-${index}`}
                type="button"
                onClick={() => onSelect(item)}
                className="group flex w-full flex-col justify-between gap-3 p-4 text-left transition-colors hover:bg-white/5 cursor-pointer sm:flex-row sm:items-center"
              >
                <div>
                  <span className="mb-1 block font-mono text-[11px] text-stone-dark">
                    {item.time}
                  </span>
                  <span className="text-base font-medium text-ink transition-colors group-hover:text-accent-light">
                    {item.result.drug?.query} <span className="text-xs text-stone">×</span> {item.result.food?.query}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`rounded border px-2.5 py-1 font-mono text-[11px] uppercase ${
                    cls === 0 ? 'border-danger/30 bg-danger/10 text-danger' :
                    cls === 1 ? 'border-safe/30 bg-safe/10 text-safe' :
                    'border-white/15 bg-white/5 text-stone-light'
                  }`}>
                    {label}
                  </span>
                  <ArrowRight size={16} className="text-stone transition-colors group-hover:text-ink" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
