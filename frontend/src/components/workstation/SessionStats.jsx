import { useMemo } from 'react';
import { BarChart3, FlaskConical, TriangleAlert, CircleCheck } from 'lucide-react';

export default function SessionStats({ history }) {
  const stats = useMemo(() => {
    const counts = { 0: 0, 1: 0, 2: 0 };
    let riskSum = 0;
    let riskN = 0;
    for (const h of history) {
      const c = h.result?.interaction?.combined_class;
      if (c in counts) counts[c] += 1;
      const r = h.result?.interaction?.risk_score;
      if (Number.isFinite(r)) {
        riskSum += r;
        riskN += 1;
      }
    }
    return { counts, avgRisk: riskN ? riskSum / riskN : null, total: history.length };
  }, [history]);

  const max = Math.max(stats.counts[0], stats.counts[1], stats.counts[2], 1);

  const rows = [
    { cls: 0, label: 'Negative', color: '#E5566B', icon: TriangleAlert, n: stats.counts[0] },
    { cls: 1, label: 'Positive', color: '#10B981', icon: CircleCheck, n: stats.counts[1] },
    { cls: 2, label: 'Non-significant', color: '#9AA3B2', icon: FlaskConical, n: stats.counts[2] },
  ];

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-bg-border bg-bg-surface px-3 py-2">
      <span className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-stone">
        <BarChart3 size={14} className="text-accent" />
        Session
      </span>
      <span className="text-sm font-semibold text-ink">{stats.total} {stats.total === 1 ? 'run' : 'runs'}</span>
      {stats.avgRisk != null && (
        <span className="hidden font-mono text-xs text-stone-light sm:inline">
          mean index {stats.avgRisk.toFixed(1)}
        </span>
      )}
      <div className="hidden items-end gap-1.5 md:flex" title="Outcome mix this session">
        {rows.map(({ cls, color, n }) => (
          <span
            key={cls}
            title={`${n} × Class ${cls}`}
            className="w-2.5 rounded-sm transition-all"
            style={{ height: `${6 + (n / max) * 18}px`, backgroundColor: color, opacity: n ? 1 : 0.25 }}
          />
        ))}
      </div>
    </div>
  );
}
