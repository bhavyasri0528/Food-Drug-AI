import { useState } from 'react';
import {
  ArrowLeftRight, Copy, Check, Download, Printer, RotateCcw, Share2,
} from 'lucide-react';

export default function ResultActions({ drug, food, result, report, exportData, mode, onSwap, onReset }) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  const [copyError, setCopyError] = useState(false);

  const interaction = result?.interaction;

  // `report` lets a caller supply its own summary text (whole-food mode);
  // otherwise the pairwise report is built from the compound result.
  function buildReport() {
    if (report) return report;
    const lines = [
      `Food_DrugAI Interaction Report — ${new Date().toLocaleString()}`,
      `Pairing: ${drug} x ${food}`,
      `Outcome: ${interaction?.class_label || `Class ${interaction?.combined_class}`} (Class ${interaction?.combined_class})`,
      Number.isFinite(interaction?.risk_score) ? `Research index: ${interaction.risk_score.toFixed(1)} / 100` : 'Research index unavailable',
      '',
      'Class probabilities:',
      ...Object.entries(interaction?.probabilities || {}).map(
        ([k, v]) => `  Class ${k}: ${(Number(v) * 100).toFixed(1)}%`
      ),
      '',
      `Drug: ${result?.drug?.query} | source=${result?.drug?.source || 'n/a'} | SMILES=${result?.drug?.smiles || 'n/a'}`,
      `Food compound: ${result?.food?.query} | source=${result?.food?.source || 'n/a'} | SMILES=${result?.food?.smiles || 'n/a'}`,
      '',
      'Top SHAP features for this pair:',
      ...((result?.drug?.top_features || []).slice(0, 6).map(
        (f) => `  ${f.feature}: ${Number(f.shap_value).toFixed(4)}`
      )),
      '',
      'Research use only — not medical advice. Consult a clinician/pharmacist.',
    ];
    return lines.join('\n');
  }

  async function copyReport() {
    try {
      setCopyError(false);
      await navigator.clipboard.writeText(buildReport());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  }

  function downloadJSON() {
    const payload = exportData ?? { drug, food, exportedAt: new Date().toISOString(), result };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `food-drugai_${drug}_${food}`.replace(/\s+/g, '-').toLowerCase() + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Allow the browser download process to acquire the blob before releasing it.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function shareLink() {
    const base = `${window.location.origin}${window.location.pathname}?drug=${encodeURIComponent(drug)}&food=${encodeURIComponent(food)}`;
    const url = mode ? `${base}&mode=${encodeURIComponent(mode)}` : base;
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(url);
      setShared(true);
      setTimeout(() => setShared(false), 1800);
    } catch {
      setShared(false);
      setCopyError(true);
    }
  }

  const btn =
    'inline-flex items-center gap-1.5 rounded-lg border border-bg-border bg-bg-surface px-3 py-2 text-xs font-medium text-stone-light transition-colors hover:border-accent/50 hover:bg-accent/10 hover:text-ink btn-press cursor-pointer';

  return (
    <div className="flex flex-wrap items-center gap-2">
      {copyError && <p role="status" className="w-full text-sm text-brass">Clipboard access is unavailable. Download the JSON report to keep a copy.</p>}
      {onSwap && (
        <button type="button" onClick={onSwap} className={btn} title="Swap drug and food inputs">
          <ArrowLeftRight size={14} />
          Swap
        </button>
      )}
      <button type="button" onClick={copyReport} className={btn} title="Copy a plain-text research summary">
        {copied ? <Check size={14} className="text-safe" /> : <Copy size={14} />}
        {copied ? 'Copied!' : 'Copy report'}
      </button>
      <button type="button" onClick={downloadJSON} className={btn} title="Download full result JSON">
        <Download size={14} />
        JSON
      </button>
      <button type="button" onClick={shareLink} className={btn} title="Copy a shareable link for this pair">
        {shared ? <Check size={14} className="text-safe" /> : <Share2 size={14} />}
        {shared ? 'Link copied' : 'Share'}
      </button>
      <button type="button" onClick={() => window.print()} className={btn} title="Print / save as PDF">
        <Printer size={14} />
        Print
      </button>
      {onReset && (
        <button type="button" onClick={onReset} className={btn} title="Clear and start a new analysis (Esc)">
          <RotateCcw size={14} />
          Reset
        </button>
      )}
    </div>
  );
}
