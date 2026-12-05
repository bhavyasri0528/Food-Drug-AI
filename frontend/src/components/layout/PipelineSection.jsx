const stages = [
  ['Resolve structures', 'The API looks up each name in its local records or PubChem. A whole-food search starts with its mapped compounds.'],
  ['Build 28 inputs', 'Eighteen descriptors summarize the two molecules. Ten flags record drug substrate and food inhibitor lookups across five CYP enzymes.'],
  ['Score and explain', 'XGBoost scores three classes. SHAP estimates which inputs moved the selected class score. The structure viewer provides a separate view of each molecule.'],
];

export default function PipelineSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">How the prediction works</h1>
      <ol className="my-8 grid gap-5 border-y border-bg-border py-6 md:grid-cols-3">
        {stages.map(([title, description], i) => (
          <li key={title} className="border-l-2 border-accent/60 pl-4">
            <span className="font-mono text-sm text-accent-light">0{i + 1}</span>
            <h2 className="my-2 text-lg font-semibold">{title}</h2>
            <p className="text-sm leading-relaxed text-ink-muted">{description}</p>
          </li>
        ))}
      </ol>
      <h2 className="text-xl font-semibold">How the model was evaluated</h2>
      <p className="my-3 max-w-3xl text-sm leading-relaxed text-ink-muted">
        The recorded canonical-model evaluation matched 20 of 27 curated examples (74.1%). This small example set is separate from the five-fold baseline cross-validation below, using ArcDFI plus augmentation. Scores are pooled out-of-fold results, not independent external validation.
      </p>
      <table className="w-full max-w-2xl text-left text-sm">
        <thead className="border-b border-bg-border text-stone"><tr><th scope="col" className="py-2">Held out during training</th><th scope="col">Accuracy</th><th scope="col">Macro F1</th></tr></thead>
        <tbody>{[['Pairs', '97.89%', '0.9791'], ['Medicines', '40.96%', '0.2716'], ['Food compounds', '62.90%', '0.5558']].map(([unit, accuracy, f1]) => (
          <tr key={unit} className="border-b border-bg-border"><th scope="row" className="py-2 font-normal">{unit}</th><td className="tabular-nums">{accuracy}</td><td className="tabular-nums">{f1}</td></tr>
        ))}</tbody>
      </table>
      <p className="mt-4 max-w-3xl text-sm text-ink-muted">Pair-grouped folds can contain familiar medicines and foods. Medicine-grouped and food-grouped folds exclude the corresponding molecule from training. The structural candidate achieved 51.73% accuracy and 0.4586 macro F1 on the same existing medicine-grouped folds; this is exploratory model development, not independent confirmation. Scores are uncalibrated and cannot establish clinical safety or benefit.</p>
    </section>
  );
}
