export default function RiskGauge({ score, accent = '#19A7A0' }) {
  const available = Number.isFinite(score) && score >= 0 && score <= 100;
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const offset = available ? circumference * (1 - score / 100) : circumference;

  return (
    <div className="relative mx-auto flex h-44 w-44 items-center justify-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 180 180" aria-hidden="true">
        <circle
          cx="90"
          cy="90"
          r={radius}
          className="fill-none stroke-white/10"
          strokeWidth="10"
        />
        {available ? (
          <circle
            cx="90"
            cy="90"
            r={radius}
            stroke={accent}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="fill-none transition-all duration-700"
          />
        ) : null}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-[11px] uppercase tracking-widest text-stone">
          Risk index
        </span>
        <span className="mt-1 font-mono text-4xl font-semibold tracking-tight text-ink">
          {available ? score.toFixed(1) : '—'}
        </span>
        <span className="mt-1 font-mono text-[11px] uppercase tracking-wide text-stone-light">
          {available ? 'of 100' : 'not available'}
        </span>
      </div>
    </div>
  );
}
