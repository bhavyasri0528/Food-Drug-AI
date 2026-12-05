import ThemeToggle from './ThemeToggle';
import { BookOpen, FlaskConical, History, HelpCircle, WifiOff } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

const NAV = [
  { id: 'analysis', label: 'Check', icon: FlaskConical },
  { id: 'history', label: 'History', icon: History },
  { id: 'method', label: 'Method', icon: BookOpen },
  { id: 'guide', label: 'Guide', icon: HelpCircle },
];

export default function Header({ tab, setTab, onHome, historyCount, health, healthMeta }) {
  const reducedMotion = useReducedMotion();
  const navButton = (item, mobile = false) => {
    const { id, label } = item;
    const active = tab === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => setTab(id)}
        aria-current={active ? 'page' : undefined}
        className={`relative isolate inline-flex items-center justify-center rounded-md font-medium transition-colors cursor-pointer ${
          mobile
            ? 'w-full min-w-0 gap-1.5 px-1.5 py-2 text-xs'
            : 'gap-2 px-3 py-2 text-sm'
        } ${
          active
            ? 'text-ink'
            : 'text-stone-light hover:bg-white/5 hover:text-ink'
        }`}
      >
        {active && (
          <motion.span
            aria-hidden="true"
            layoutId={mobile ? 'mobile-nav-highlight' : 'desktop-nav-highlight'}
            transition={{ duration: reducedMotion ? 0 : 0.22, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-x-3 bottom-0 h-px bg-accent"
          />
        )}
        <span className="truncate">{label}</span>
        {id === 'history' && historyCount > 0 && !mobile ? (
          <span className={`rounded bg-white/10 font-mono text-stone-light ${
            mobile ? 'px-1 py-0.5 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'
          }`}>
            {historyCount}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <header className="site-header sticky top-0 z-30 w-full border-b border-bg-border bg-bg">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:px-8">
        <button
          type="button"
          onClick={onHome}
          aria-label="Food Drug AI home"
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="flex h-9 w-9 items-center justify-center text-accent">
            <FlaskConical size={18} />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-semibold tracking-tight text-ink">
              Food_Drug<span className="text-accent">AI</span>
            </span>
          </span>
        </button>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV.map(item => navButton(item))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="hidden items-center gap-1.5 rounded-md border border-bg-border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wide sm:flex">
            {health === 'ready' ? (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-safe" />
                <span className="whitespace-nowrap text-safe">
                  API ready{healthMeta ? ` · ${healthMeta.modelVariant === 'structural' ? '1042f exp' : `${healthMeta.nFeatures}f`}` : ''}
                </span>
              </>
            ) : health === 'checking' ? (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-brass" />
                <span className="text-brass">Checking</span>
              </>
            ) : (
              <>
                <WifiOff size={11} className="text-stone" />
                <span className="text-stone">Demo mode</span>
              </>
            )}
          </div>
        </div>
      </div>

      <nav className="grid grid-cols-4 gap-1 border-t border-bg-border px-2 py-1.5 md:hidden" aria-label="Primary mobile">
        {NAV.map(item => navButton(item, true))}
      </nav>
    </header>
  );
}
