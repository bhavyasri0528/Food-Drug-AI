const VARIANTS = {
  primary:
    'bg-accent text-[#04110F] border border-accent hover:bg-accent-light hover:border-accent-light',
  secondary:
    'bg-bg-elevated text-ink border border-bg-border hover:border-accent/50 hover:text-white',
  outline:
    'bg-transparent text-ink border border-bg-border hover:border-accent/50',
  ghost:
    'bg-transparent text-stone-light border border-transparent hover:bg-white/5 hover:text-ink',
  danger:
    'bg-transparent text-danger border border-danger/40 hover:bg-danger/10',
  brass:
    'bg-brass text-[#1F190F] border border-brass hover:bg-brass-light',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
};

export default function Button({
  children,
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...rest
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors btn-press cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${VARIANTS[variant] || VARIANTS.secondary} ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
