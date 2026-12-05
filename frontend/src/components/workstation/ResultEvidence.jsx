export default function ResultEvidence({ result, whole = false }) {
  const evaluation = result.drug_evaluation;
  const compounds = result.all_compounds || [];
  const names = rows => rows.map(row => row.compound).join(', ') || 'None';
  const feature = result.drug?.top_features?.[0]?.feature;
  return (
    <section className="my-4 rounded-lg border border-bg-border bg-bg-surface p-4 text-sm text-ink-muted">
      <h3 className="font-semibold text-ink">Held-out evaluation & coverage</h3>
      <p className="mt-1 text-xs text-stone">Separate test performance, not confidence in this individual prediction.</p>
      <p className="mt-2">
        {evaluation
          ? `In the baseline medicine-grouped cross-validation experiment, ${evaluation.correct} of ${evaluation.tested} pairs for this medicine were correctly labeled when it was excluded from its training fold.`
          : result.curated_cases > 0
            ? `The separate example test set includes ${result.curated_cases} ${result.curated_cases === 1 ? 'pair' : 'pairs'} with this medicine. There is no held-out accuracy score for its exact structure.`
            : result.drug_evaluation === null
              ? 'Only the overall test result is available for this medicine.'
              : 'This saved result has no testing details. Run the check again for current coverage.'}
        {' '}Baseline five-fold medicine-grouped cross-validation: 40.96% accuracy (macro F1 0.2716). The structural candidate scored 51.73% (macro F1 0.4586) on the same existing medicine-grouped folds. That candidate result is exploratory, not independent external validation. Neither score is this prediction’s probability.
      </p>
      <details className="mt-3 border-t border-bg-border pt-3">
        <summary className="cursor-pointer font-medium text-ink">Why this result?</summary>
        {whole ? (
          <div className="mt-2 space-y-2">
            {compounds.every(row => typeof row.counted === 'boolean') && compounds.length > 0 ? <>
              <p>Counted toward the result: {names(compounds.filter(row => row.counted))}.</p>
              <p>Set aside because a negative label had no shared enzyme on the panel: {names(compounds.filter(row => !row.counted))}.</p>
            </> : <p>Vote details are unavailable for this result.</p>}
            <p>Could not score: {result.skipped_compounds?.join(', ') || (result.skipped_compounds ? 'None' : 'Details unavailable')}.</p>
            {Number.isInteger(result.outside_selection) && <p>Other mapped compounds outside your selection: {result.outside_selection}.</p>}
          </div>
        ) : <p className="mt-2">The model selected the label with the highest score based on the two molecules and their enzyme flags. {feature ? `The feature with the largest estimated influence on the selected label was ${feature}. Open the feature breakdown for details.` : 'A feature breakdown is unavailable for this result.'}</p>}
      </details>
    </section>
  );
}
