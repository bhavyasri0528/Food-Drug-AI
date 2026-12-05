import { useEffect, useId, useRef, useState } from 'react';
import { Pill, Leaf } from 'lucide-react';
import { API } from '../../lib/api';

async function request(url, { signal, timeout = 10000, ...options } = {}) {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return await res.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export default function CompoundInput({
  kind,
  label,
  value,
  onChange,
  disabled,
  suggestUrl,
  sourceTag,
  placeholder,
  helper,
}) {
  const id = useId();
  const suggestionKey = JSON.stringify([kind, value.trim(), disabled, suggestUrl]);
  const [suggestionState, setSuggestionState] = useState({
    key: '',
    suggestions: [],
    lookupError: false,
  });
  const suggestions = suggestionState.key === suggestionKey ? suggestionState.suggestions : [];
  const lookupError = suggestionState.key === suggestionKey && suggestionState.lookupError;
  const [open, setOpen] = useState(false);
  const [activeSelection, setActiveSelection] = useState({ key: '', index: -1 });
  const activeIdx = activeSelection.key === suggestionKey ? activeSelection.index : -1;
  const wrapRef = useRef(null);
  const Icon = kind === 'drug' ? Pill : Leaf;
  const isDrug = kind === 'drug';

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    if (disabled || value.trim().length < 2) {
      return () => {
        active = false;
        controller.abort();
      };
    }

    const timer = setTimeout(async () => {
      const query = encodeURIComponent(value.trim());
      const url = kind === 'drug'
        ? `${API}/drugs/search?q=${query}`
        : (suggestUrl ? `${suggestUrl}${query}` : `${API}/foods/search?q=${query}`);

      try {
        const data = await request(url, { signal: controller.signal });
        const items = data.results;

        if (active) {
          setSuggestionState({
            key: suggestionKey,
            suggestions: Array.isArray(items)
              ? items.filter(item => typeof item === 'string').slice(0, 8)
              : [],
            lookupError: false,
          });
        }
      } catch (error) {
        if (active && error.name !== 'AbortError') {
          setSuggestionState({ key: suggestionKey, suggestions: [], lookupError: true });
        }
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [kind, value, disabled, suggestUrl, suggestionKey]);

  useEffect(() => {
    function onDocClick(e) {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  function choose(item) {
    onChange(item);
    setOpen(false);
    setActiveSelection({ key: '', index: -1 });
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      return;
    }
    if (!open || !suggestions.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSelection({
        key: suggestionKey,
        index: Math.min(activeIdx + 1, suggestions.length - 1),
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSelection({ key: suggestionKey, index: Math.max(activeIdx - 1, 0) });
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      choose(suggestions[activeIdx]);
    }
  }

  const showDropdown =
    open &&
    !disabled &&
    value.trim().length >= 2 &&
    (suggestions.length > 0 || lookupError);

  return (
    <div className="relative flex-1" ref={wrapRef}>
      <label htmlFor={id} className="mb-2 block font-mono text-xs uppercase tracking-wide text-stone">
        {label || (isDrug ? 'Medicine' : 'Food compound')}
      </label>

      <div className="relative flex items-center">
        <div className="pointer-events-none absolute left-4 text-stone-light">
          <Icon size={18} className={isDrug ? 'text-accent-light' : 'text-brass'} />
        </div>

        <input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown && suggestions.length > 0}
          aria-controls={showDropdown && suggestions.length ? id + '-options' : undefined}
          aria-activedescendant={showDropdown && activeIdx >= 0 ? id + '-option-' + activeIdx : undefined}
          value={value}
          onChange={e => {
            onChange(e.target.value);
            setActiveSelection({ key: '', index: -1 });
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder || (isDrug ? 'e.g. Warfarin, Simvastatin' : 'e.g. Naringin, Berberine')}
          maxLength={100}
          required
          disabled={disabled}
          autoComplete="off"
          spellCheck={false}
          className="w-full rounded-lg border border-bg-border bg-bg-surface py-3 pl-12 pr-4 text-base text-ink placeholder:text-stone-dark transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent disabled:opacity-60"
        />
      </div>

      {showDropdown && (
        <div id={id + '-options'} role={lookupError ? 'status' : 'listbox'} aria-label="Suggestions" className="absolute left-0 top-full z-50 mt-1.5 max-h-60 w-full overflow-y-auto rounded-lg border border-bg-border bg-bg-elevated py-1 shadow-2xl">
          {lookupError ? (
            <div className="px-4 py-3 font-mono text-xs text-stone-light">
              Suggestions are unavailable. You can still type the full name.
            </div>
          ) : (
            suggestions.map((item, i) => (
              <button
                type="button"
                key={item}
                id={id + '-option-' + i}
                role="option"
                aria-selected={i === activeIdx}
                tabIndex={-1}
                className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                  i === activeIdx ? 'bg-accent/20 text-ink' : 'text-stone-light hover:bg-white/5 hover:text-ink'
                }`}
                onMouseEnter={() => setActiveSelection({ key: suggestionKey, index: i })}
                onClick={() => choose(item)}
              >
                <span className="mr-2 truncate font-medium">{item}</span>
                <span className="flex-shrink-0 font-mono text-[10px] uppercase tracking-wide text-stone">
                  {isDrug ? 'Local' : (sourceTag || 'FooDB')}
                </span>
              </button>
            ))
          )}
        </div>
      )}

      <div className="mt-1.5 flex items-center justify-between text-sm text-stone">
        <span>
          {helper || (isDrug
            ? 'Look up a medicine by name'
            : 'Search by compound name')}
        </span>
      </div>
    </div>
  );
}
