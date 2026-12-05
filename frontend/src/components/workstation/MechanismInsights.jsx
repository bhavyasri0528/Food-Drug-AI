import { useState } from 'react';
import { Card } from '../ui';

export default function MechanismInsights({ result }) {
  const [view, setView] = useState('Model');
  const shared = result.cyp?.shared_enzymes;
  const features = result.drug?.top_features || [];
  return (
    <Card className="p-5 sm:p-6">
      <h3 className="text-lg font-semibold text-ink">Inspect the evidence</h3>
      <div className="my-4 flex flex-wrap gap-2" role="group" aria-label="Evidence view">
        {['Model', 'Enzymes', 'Features'].map(label => (
          <button key={label} type="button" aria-pressed={view === label} onClick={() => setView(label)}
            className={`rounded border px-3 py-2 text-sm ${view === label ? 'border-accent bg-accent/10 text-ink' : 'border-bg-border text-stone'}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="text-sm leading-relaxed text-ink-muted">
        {view === 'Model' && <p>The model selected <strong className="text-ink">{result.interaction.class_label}</strong> for this pair. The scores describe how the model classified the structures. Clinical effects require separate evidence.</p>}
        {view === 'Enzymes' && <p>{shared?.length ? `Both structures have flags for ${shared.join(', ')} in the five-enzyme panel.` : Array.isArray(shared) ? 'The lookup found no shared enzyme flags in the five-enzyme panel.' : 'Enzyme details are unavailable for this result.'} The panel covers only part of how a medicine is processed.</p>}
        {view === 'Features' && (features.length ? <ul className="divide-y divide-bg-border">{features.map(item => <li key={item.feature} className="flex justify-between gap-4 py-2"><span>{item.feature}</span><span className="font-mono tabular-nums">{Number(item.shap_value).toFixed(3)}</span></li>)}</ul> : <p>No feature contributions are available for this result.</p>)}
      </div>
    </Card>
  );
}
