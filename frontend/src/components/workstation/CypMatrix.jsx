import { useState } from 'react';
import { ShieldAlert, AlertCircle, Info, Zap } from 'lucide-react';
import CyberCard from '../reactbits/CyberCard';

const ENZYMES = [
  {
    id: '1A2',
    name: 'CYP1A2',
    role: 'Metabolizes caffeine, theophylline, melatonin, and polycyclic aromatics (~9% of drugs).',
    organ: 'Hepatic parenchyma',
  },
  {
    id: '2C9',
    name: 'CYP2C9',
    role: 'Primary clearance path for warfarin, NSAIDs, phenytoin, and sulfonylureas (~16% of drugs).',
    organ: 'Liver microsomes',
  },
  {
    id: '2C19',
    name: 'CYP2C19',
    role: 'Activates clopidogrel; clears proton pump inhibitors, diazepam, and antidepressants (~8% of drugs).',
    organ: 'Hepatic reticulum',
  },
  {
    id: '2D6',
    name: 'CYP2D6',
    role: 'Bioactivates codeine and tamoxifen; clears beta-blockers and SSRIs (~25% of drugs). Polymorphic.',
    organ: 'Hepatic and brain tissue',
  },
  {
    id: '3A4',
    name: 'CYP3A4',
    role: 'The primary metabolic engine, clearing >50% of prescription therapeutics (statins, macrolides, calcium channel blockers). Highly vulnerable to food furanocoumarins.',
    organ: 'Small intestine and liver',
  },
];

// Well-known pharmacogenomic interactions
const CYP_KNOWN = {
  Warfarin: { substrates: ['2C9', '1A2', '3A4'] },
  Simvastatin: { substrates: ['3A4'] },
  Metformin: { substrates: [] }, // cleared renally by OCT2/MATE
  Aspirin: { substrates: ['2C9'] },
  Phytonadione: { inhibitors: [] },
  Naringin: { inhibitors: ['3A4', '1A2'] },
  Berberine: { inhibitors: ['2D6', '3A4', '2C9'] },
  'Ascorbic acid': { inhibitors: [] },
};

export default function CypMatrix({ drugName, foodName, cyp }) {
  const [selectedEnzyme, setSelectedEnzyme] = useState(null);

  // Prefer live backend CYP flags (the exact signal the model saw);
  // fall back to the literature table when unavailable (e.g. history items).
  const live = cyp && (cyp.drug_substrates || cyp.food_inhibitors || cyp.shared_enzymes);
  const drugSubs = live ? (cyp.drug_substrates || []) : (CYP_KNOWN[drugName]?.substrates || []);
  const foodInhs = live ? (cyp.food_inhibitors || []) : (CYP_KNOWN[foodName]?.inhibitors || []);

  const hasAnyBottleneck = ENZYMES.some((e) => drugSubs.includes(e.id) && foodInhs.includes(e.id));

  return (
    <CyberCard
      glow={hasAnyBottleneck ? 'rose' : 'cyan'}
      badge={live ? 'CYP450 flags' : 'Literature reference'}
    >
      <div className="p-5 sm:p-6 md:p-7">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-accent">
              <AlertCircle size={14} className={hasAnyBottleneck ? 'text-danger' : 'text-accent'} />
              Pharmacokinetic clearance · CYP450 isoenzyme network
            </div>
            <h3 className="mt-1 text-lg font-semibold text-ink">
              Hepatic cytochrome P450 competitive pathways
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hasAnyBottleneck ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-danger/40 bg-danger/10 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide text-danger">
                <span className="h-1.5 w-1.5 rounded-full bg-danger" />
                Shared enzyme flags
              </span>
            ) : null}
            <span className="self-start rounded-md border border-bg-border bg-bg-elevated px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide text-stone-light sm:self-auto">
              {live ? 'Live model CYP flags' : 'Literature reference'}
            </span>
          </div>
        </div>

        <p className="mb-5 max-w-3xl text-sm leading-relaxed text-ink-muted">
          Select an enzyme to inspect its flags. A shared flag means the medicine is listed as a substrate and the food compound as an inhibitor for that enzyme.
        </p>

        {/* Enzyme Cards Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ENZYMES.map((enzyme) => {
            const isSubstrate = drugSubs.includes(enzyme.id);
            const isInhibitor = foodInhs.includes(enzyme.id);
            const isBottleneck = isSubstrate && isInhibitor;
            const involved = isSubstrate || isInhibitor;

            return (
              <button
                key={enzyme.id}
                type="button"
                onClick={() => setSelectedEnzyme(enzyme)}
                className={`flex flex-col justify-between rounded-lg border p-4 text-left transition-colors cursor-pointer ${
                  isBottleneck
                    ? 'border-danger/40 bg-danger/5 hover:border-danger/60'
                    : involved
                      ? 'border-accent/30 bg-accent/5 hover:border-accent/50'
                      : 'border-bg-border bg-bg-subtle opacity-70 hover:opacity-100'
                }`}
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-base font-semibold text-ink">{enzyme.name}</span>
                    {isBottleneck ? (
                      <span className="h-2.5 w-2.5 rounded-full bg-danger" />
                    ) : (
                      <Info size={14} className="text-stone" />
                    )}
                  </div>

                  <div className="space-y-1.5 font-mono text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-stone">Drug substrate</span>
                      <span className={isSubstrate ? 'font-semibold text-accent-light' : 'text-stone-dark'}>
                        {isSubstrate ? 'YES' : 'NO'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-stone">Food inhibitor</span>
                      <span className={isInhibitor ? 'font-semibold text-danger' : 'text-stone-dark'}>
                        {isInhibitor ? 'YES' : 'NO'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 border-t border-white/10 pt-2.5">
                  {isBottleneck ? (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-danger">
                      <ShieldAlert size={13} />
                      Shared CYP flag
                    </span>
                  ) : isSubstrate ? (
                    <span className="font-mono text-[11px] text-accent-light">Drug substrate flag</span>
                  ) : (
                    <span className="font-mono text-[11px] text-stone">No shared flag</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Enzyme Details */}
        {selectedEnzyme && (
          <div className="mt-4 flex flex-col gap-3 rounded-lg border border-accent/30 bg-accent/5 p-4 animate-fade-in sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-accent-light">
                <Zap size={13} />
                <span className="font-semibold uppercase">{selectedEnzyme.name} clearance profile</span>
                <span className="text-stone">·</span>
                <span className="text-stone-light">{selectedEnzyme.organ}</span>
              </div>
              <p className="max-w-3xl text-sm leading-relaxed text-ink-muted">
                {selectedEnzyme.role}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedEnzyme(null)}
              className="self-start rounded-md border border-accent/30 px-3 py-1.5 font-mono text-xs text-accent-light transition-colors hover:border-accent/50 hover:text-ink sm:self-auto cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>
    </CyberCard>
  );
}
