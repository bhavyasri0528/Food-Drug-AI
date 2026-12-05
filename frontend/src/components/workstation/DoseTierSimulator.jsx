import { useState } from 'react';
import { TrendingUp, AlertTriangle, ShieldCheck } from 'lucide-react';
import { DOSAGE_TIERS } from './doseTiers';

/**
 * DoseTierSimulator — shared dose-response widget (no outer card).
 * Illustrative scaling of a caller-provided base score, NOT a
 * pharmacokinetic model. Callers must pass a basisNote explaining
 * exactly what the base score is derived from.
 */
const TONE_BORDER = {
  accent: 'border-accent/50 bg-accent/5',
  brass: 'border-brass/50 bg-brass/5',
  danger: 'border-danger/50 bg-danger/5',
};

const TONE_TEXT = {
  accent: 'text-accent-light',
  brass: 'text-brass',
  danger: 'text-danger',
};

export default function DoseTierSimulator({ baseScore, basisNote, tierIndex: controlled, onTierChange }) {
  const [internal, setInternal] = useState(1); // default to standard
  const tierIndex = controlled ?? internal;
  const setTierIndex = (i) => {
    setInternal(i);
    onTierChange?.(i);
  };

  const currentTier = DOSAGE_TIERS[tierIndex];
  const valid = Number.isFinite(baseScore);
  const projectedScore = valid ? Math.min(100, Math.round(baseScore * currentTier.multiplier)) : null;
  const isElevated = projectedScore !== null && projectedScore >= 60;
  const isModerate = projectedScore !== null && projectedScore >= 30 && projectedScore < 60;
  const tone = !valid ? 'neutral' : isElevated ? 'danger' : isModerate ? 'brass' : 'accent';

  return (
    <div>
      {/* Tier Selector Buttons */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {DOSAGE_TIERS.map((tier, idx) => {
          const active = idx === tierIndex;
          return (
            <button
              key={tier.id}
              type="button"
              aria-pressed={active}
              onClick={() => setTierIndex(idx)}
              className={`rounded-lg border p-4 text-left transition-colors cursor-pointer ${
                active
                  ? TONE_BORDER[tier.tone]
                  : 'border-bg-border bg-bg-subtle text-stone-light hover:border-white/20'
              }`}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold uppercase tracking-wide text-ink">
                  {tier.label}
                </span>
                <span className={`rounded border px-1.5 py-0.5 font-mono text-[11px] ${
                  active ? 'border-white/20 bg-white/10 text-ink' : 'border-bg-border bg-bg-surface text-stone'
                }`}>
                  {tier.multiplier}x
                </span>
              </div>
              <p className="text-xs leading-relaxed text-stone-light">
                {tier.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Projected Exposure Readout */}
      <div className={`flex flex-col items-start justify-between gap-4 rounded-lg border p-5 md:flex-row md:items-center ${
        tone === 'danger'
          ? 'border-danger/40 bg-danger/5'
          : tone === 'brass'
            ? 'border-brass/40 bg-brass/5'
            : tone === 'accent'
              ? 'border-accent/40 bg-accent/5'
              : 'border-bg-border bg-bg-subtle'
      }`}>
        <div className="w-full space-y-1.5 text-left md:w-auto">
          <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-stone">
            <TrendingUp size={14} className={TONE_TEXT[tone] || 'text-stone'} />
            <span>Scaled research index</span>
          </div>
          <p className="max-w-xl text-sm leading-relaxed text-ink-muted">
            The index uses a fixed multiplier and is capped at 100.
          </p>
          {basisNote && (
            <p className="max-w-xl font-mono text-[11px] leading-relaxed text-stone">
              {basisNote}
            </p>
          )}
        </div>

        <div className="flex flex-shrink-0 items-center gap-4">
          <div className="text-right">
            <span className="block font-mono text-4xl font-semibold tracking-tight text-ink">
              {valid ? (<>{projectedScore} <span className="font-mono text-xs font-normal text-stone">/ 100</span></>) : '—'}
            </span>
            <span className={`font-mono text-[11px] uppercase tracking-wide ${
              !valid ? 'text-stone' : isElevated ? 'text-danger' : isModerate ? 'text-brass' : 'text-accent-light'
            }`}>
              {!valid ? 'Score unavailable' : isElevated ? 'Upper index range' : isModerate ? 'Middle index range' : 'Lower index range'}
            </span>
          </div>

          <div className={`flex h-11 w-11 items-center justify-center rounded-lg border ${
            isElevated
              ? 'border-danger/40 bg-danger/10 text-danger'
              : isModerate
                ? 'border-brass/40 bg-brass/10 text-brass'
                : 'border-accent/40 bg-accent/10 text-accent'
          }`}>
            {isElevated ? <AlertTriangle size={22} /> : <ShieldCheck size={22} />}
          </div>
        </div>
      </div>
    </div>
  );
}
