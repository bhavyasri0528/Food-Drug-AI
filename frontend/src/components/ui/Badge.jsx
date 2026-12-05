const TONES = {
  neutral: 'bg-white/5 text-stone-light border-white/10',
  accent: 'bg-accent/10 text-accent-light border-accent/30',
  danger: 'bg-danger/10 text-danger border-danger/30',
  safe: 'bg-safe/10 text-safe border-safe/30',
  brass: 'bg-brass/10 text-brass border-brass/30',
};

export default function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] font-medium uppercase tracking-wide ${TONES[tone] || TONES.neutral} ${className}`}
    >
      {children}
    </span>
  );
}
