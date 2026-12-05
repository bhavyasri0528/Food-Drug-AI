const TONES = {
  default: 'border-bg-border',
  accent: 'border-accent/30',
  danger: 'border-danger/30',
  safe: 'border-safe/30',
  brass: 'border-brass/30',
  muted: 'border-bg-border/70',
};

export default function Card({
  children,
  as: Tag = 'section',
  tone = 'default',
  className = '',
  ...rest
}) {
  return (
    <Tag
      className={`rounded-md border bg-bg-surface ${TONES[tone] || TONES.default} ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
