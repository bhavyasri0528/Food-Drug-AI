import { Activity, HelpCircle } from 'lucide-react';
import CyberCard from '../reactbits/CyberCard';

export default function ShapAnalysis({ compound, explainedClass, labels }) {
  const rawFeatures = compound?.top_features || [];
  const features = rawFeatures
    .filter((item) => Number.isFinite(item.shap_value))
    .slice(0, 6);

  const maximum = Math.max(
    ...features.map((item) => Math.abs(item.shap_value)),
    0.00001
  );

  const classNameStr = labels?.[String(explainedClass)] || `Class ${explainedClass}`;

  return (
    <CyberCard glow="cyan" badge="SHAP attribution">
      <div className="p-5 sm:p-6 md:p-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-accent">
              <Activity size={14} />
              Explainable AI
            </div>
            <h3 className="mt-1 text-lg font-semibold text-ink">
              Feature influence for {classNameStr}
            </h3>
          </div>
          <span className="self-start rounded-md border border-bg-border bg-bg-elevated px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide text-stone-light sm:self-auto">
            Pairwise MOE + CYP450
          </span>
        </div>

        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-muted">
          Shapley additive explanations show how each physicochemical descriptor and metabolic
          enzyme pushes the model toward or away from this classification.
        </p>

        {!features.length ? (
          <div className="mt-6 rounded-lg border border-dashed border-bg-border bg-bg-subtle p-6 text-center font-mono text-xs text-stone">
            SHAP attribution matrix not returned for this pair.
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {features.map((item) => {
              const positive = item.shap_value >= 0;
              const widthPct = Math.min(100, (Math.abs(item.shap_value) / maximum) * 100);

              return (
                <div key={item.feature} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 font-mono text-xs">
                    <span className="truncate text-stone-light">{item.feature}</span>
                    <code
                      className={`rounded border px-2 py-0.5 font-semibold ${
                        positive
                          ? 'border-accent/30 bg-accent/10 text-accent-light'
                          : 'border-brass/30 bg-brass/10 text-brass'
                      }`}
                    >
                      {positive ? '+' : ''}{item.shap_value.toFixed(4)}
                    </code>
                  </div>

                  <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/5 bg-black/30">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${positive ? 'bg-accent' : 'bg-brass'}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex items-center gap-2 border-t border-bg-border pt-4 font-mono text-xs text-stone">
          <HelpCircle size={14} className="flex-shrink-0 text-accent" />
          <span>
            Teal increases the probability of {classNameStr}; brass penalizes it.
          </span>
        </div>
      </div>
    </CyberCard>
  );
}
