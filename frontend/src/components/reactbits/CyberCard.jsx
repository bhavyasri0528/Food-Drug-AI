import Badge from '../ui/Badge';

/**
 * Flat research panel used across the workstation.
 *
 * The historical "cyber" props are still accepted so existing callers keep
 * working, but decorative beams, scanlines, corner brackets, gradients and
 * glow are intentionally not rendered.
 */
const TONES = {
  cyan: 'accent',
  teal: 'accent',
  emerald: 'safe',
  safe: 'safe',
  rose: 'danger',
  danger: 'danger',
  amber: 'brass',
  brass: 'brass',
  neutral: 'neutral',
  rainbow: 'neutral',
};

const BORDERS = {
  accent: 'border-accent/25',
  safe: 'border-safe/25',
  danger: 'border-danger/25',
  brass: 'border-brass/25',
  neutral: 'border-bg-border',
};

export default function CyberCard({
  children,
  className = '',
  glow = 'neutral',
  badge = null,
}) {
  const tone = TONES[glow] || 'neutral';
  const border = BORDERS[tone] || BORDERS.neutral;

  return (
    <section
      className={`relative flex flex-col overflow-hidden rounded-xl border bg-bg-surface ${border} ${className}`}
    >
      {badge ? (
        <div className="flex justify-end border-b border-white/5 px-4 py-2">
          <Badge tone={tone === 'neutral' ? 'neutral' : tone}>{badge}</Badge>
        </div>
      ) : null}
      <div className="relative min-h-0 w-full flex-1">{children}</div>
    </section>
  );
}
