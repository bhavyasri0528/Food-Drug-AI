import { useState } from 'react';
import { Sliders } from 'lucide-react';
import CyberCard from '../reactbits/CyberCard';
import DoseTierSimulator from './DoseTierSimulator';
import { DOSAGE_TIERS } from './doseTiers';

const TONE_TO_GLOW = { accent: 'cyan', brass: 'amber', danger: 'rose' };

export default function DosageSimulator({ baseScore, basisNote }) {
  const [tierIndex, setTierIndex] = useState(1); // mirrors the widget tier for card border
  const tier = DOSAGE_TIERS[tierIndex] || DOSAGE_TIERS[1];
  const glow = TONE_TO_GLOW[tier.tone] || 'cyan';

  return (
    <CyberCard glow={glow} badge="Dose response">
      <div className="p-5 sm:p-6 md:p-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-accent">
              <Sliders size={14} />
              Dose-response sensitivity
            </div>
            <h3 className="mt-1 text-lg font-semibold text-ink">
              Explore the index multiplier
            </h3>
          </div>
          <span className="self-start rounded-md border border-bg-border bg-bg-elevated px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide text-stone-light sm:self-auto">
            Model index
          </span>
        </div>

        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-muted">
          Choose a scenario to multiply the starting index. The calculation illustrates a scale change and does not estimate blood concentrations.
        </p>

        <div className="mt-5">
          <DoseTierSimulator
            baseScore={baseScore}
            basisNote={basisNote}
            tierIndex={tierIndex}
            onTierChange={setTierIndex}
          />
        </div>
      </div>
    </CyberCard>
  );
}
