import { Scale, Check, AlertTriangle, Dna } from 'lucide-react';
import CyberCard from '../reactbits/CyberCard';

// Common descriptor approximations for chemical insight
const MOLECULE_PROPS = {
  Warfarin: { mw: 308.33, logp: 2.7, hbd: 1, hba: 4, tpsa: 69.2, rotb: 4 },
  Simvastatin: { mw: 418.57, logp: 4.4, hbd: 1, hba: 5, tpsa: 72.8, rotb: 7 },
  Metformin: { mw: 129.16, logp: -1.4, hbd: 3, hba: 4, tpsa: 88.0, rotb: 2 },
  Aspirin: { mw: 180.16, logp: 1.2, hbd: 1, hba: 4, tpsa: 63.6, rotb: 3 },
  Phytonadione: { mw: 450.70, logp: 8.9, hbd: 0, hba: 2, tpsa: 34.1, rotb: 14 },
  Naringin: { mw: 580.53, logp: -0.6, hbd: 8, hba: 14, tpsa: 228.0, rotb: 6 },
  Berberine: { mw: 336.36, logp: 2.9, hbd: 0, hba: 4, tpsa: 42.4, rotb: 1 },
  'Ascorbic acid': { mw: 176.12, logp: -1.9, hbd: 4, hba: 6, tpsa: 107.0, rotb: 2 },
};

export default function MolecularTelemetry({ drugName, foodName, similarity }) {
  const drugData = MOLECULE_PROPS[drugName] || {};
  const foodData = MOLECULE_PROPS[foodName] || {};
  const tani = Number.isFinite(similarity?.tanimoto) ? similarity.tanimoto : null;
  const pct = tani === null ? null : (tani * 100).toFixed(1);

  const metrics = [
    {
      label: 'Molecular weight',
      unit: 'g/mol',
      drugVal: `${drugData.mw} g/mol`,
      foodVal: `${foodData.mw} g/mol`,
      rule: 'Lipinski limit ≤ 500 g/mol',
      drugPass: drugData.mw <= 500,
      foodPass: foodData.mw <= 500,
    },
    {
      label: 'Lipophilicity (logP)',
      unit: 'octanol/water',
      drugVal: `${drugData.logp}`,
      foodVal: `${foodData.logp}`,
      rule: 'Optimal absorption logP ≤ 5.0',
      drugPass: drugData.logp <= 5.0,
      foodPass: foodData.logp <= 5.0,
    },
    {
      label: 'H-bond donors',
      unit: 'counts',
      drugVal: `${drugData.hbd}`,
      foodVal: `${foodData.hbd}`,
      rule: 'Standard limit ≤ 5 donors',
      drugPass: drugData.hbd <= 5,
      foodPass: foodData.hbd <= 5,
    },
    {
      label: 'H-bond acceptors',
      unit: 'counts',
      drugVal: `${drugData.hba}`,
      foodVal: `${foodData.hba}`,
      rule: 'Standard limit ≤ 10 acceptors',
      drugPass: drugData.hba <= 10,
      foodPass: foodData.hba <= 10,
    },
    {
      label: 'Polar surface area (TPSA)',
      unit: 'Å²',
      drugVal: `${drugData.tpsa} Å²`,
      foodVal: `${foodData.tpsa} Å²`,
      rule: 'Cellular permeation TPSA ≤ 140 Å²',
      drugPass: drugData.tpsa <= 140,
      foodPass: foodData.tpsa <= 140,
    },
  ];

  return (
    <CyberCard glow="cyan" badge="Physicochemical descriptors">
      <div className="p-5 sm:p-6 md:p-7">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-accent">
              <Scale size={14} />
              Molecular chemoinformatics
            </div>
            <h3 className="mt-1 text-lg font-semibold text-ink">Comparative descriptor telemetry</h3>
          </div>
          <span className="self-start rounded-md border border-bg-border bg-bg-elevated px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide text-stone-light sm:self-auto">
            Lipinski rule of five
          </span>
        </div>

        {tani !== null && (
          <div className="mt-5 flex flex-col gap-4 rounded-lg border border-bg-border bg-bg-subtle p-4 sm:flex-row sm:items-center">
            <div className="flex flex-shrink-0 items-center gap-2">
              <span className="rounded-md bg-accent/10 p-2 text-accent">
                <Dna size={16} />
              </span>
              <span className="font-mono text-xs uppercase tracking-wide text-stone-light">
                Structural similarity
              </span>
            </div>

            <div
              className="relative h-2.5 flex-1 overflow-hidden rounded-full border border-white/5 bg-black/30"
              role="progressbar"
              aria-valuenow={Number(pct)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Structural similarity ${pct}%`}
            >
              <div
                className="h-full rounded-full bg-accent transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="flex-shrink-0 text-right">
              <code className="font-mono text-base font-semibold text-accent-light">{pct}%</code>
              <span className="block text-xs text-stone-light">
                {similarity.band || 'Morgan fingerprint Tanimoto'}
              </span>
            </div>
          </div>
        )}

        <p className="mt-4 text-xs text-stone">Listed descriptors are stored reference approximations, not measurements of this pairing. Missing reference values are unavailable.</p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-bg-border font-mono text-[11px] uppercase tracking-wide text-stone">
                <th className="pb-3 pr-4">Physicochemical metric</th>
                <th className="px-4 pb-3 font-semibold text-accent-light">{drugName} (drug)</th>
                <th className="px-4 pb-3 font-semibold text-brass">{foodName} (food)</th>
                <th className="pb-3 pl-4">Bioavailability criterion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {metrics.map((m) => (
                <tr key={m.label} className="transition-colors hover:bg-white/[0.03]">
                  <td className="py-3 pr-4 font-medium text-ink">{m.label}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{drugData.mw ? m.drugVal : 'Unavailable'}</span>
                      {drugData.mw && (m.drugPass ? (
                        <span className="rounded bg-safe/10 p-0.5 text-safe">
                          <Check size={13} />
                        </span>
                      ) : (
                        <span className="rounded bg-brass/10 p-0.5 text-brass">
                          <AlertTriangle size={13} />
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{foodData.mw ? m.foodVal : 'Unavailable'}</span>
                      {foodData.mw && (m.foodPass ? (
                        <span className="rounded bg-safe/10 p-0.5 text-safe">
                          <Check size={13} />
                        </span>
                      ) : (
                        <span className="rounded bg-brass/10 p-0.5 text-brass">
                          <AlertTriangle size={13} />
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 pl-4 font-mono text-xs text-stone-light">{m.rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </CyberCard>
  );
}
