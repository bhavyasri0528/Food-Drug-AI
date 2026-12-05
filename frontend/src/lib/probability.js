// Display precision only; never round the underlying probability or bar width.
export function formatProbability(value) {
  if (!Number.isFinite(value)) return '—';
  const percent = value * 100;
  if (percent > 0 && percent < 0.1) return '<0.1%';
  if (percent < 100 && percent > 99.9) return '>99.9%';
  return `${percent.toFixed(1)}%`;
}
