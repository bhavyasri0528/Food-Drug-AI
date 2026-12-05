import { useEffect, useRef, useState } from 'react';
import { FlaskConical, Leaf, ShieldCheck } from 'lucide-react';
import CyberCard from '../reactbits/CyberCard';
import { API } from '../../lib/api';

// Class chip colors follow the canonical palette:
// 0 Negative = red · 1 Positive = green · 2 Non-significant = gray
const CLASS_CHIP = {
  0: 'border-danger/30 text-danger bg-danger/10',
  1: 'border-safe/30 text-safe bg-safe/10',
  2: 'border-white/15 text-stone-light bg-white/5',
};
const REQUEST_TIMEOUT_MS = 5 * 60 * 1000;

export default function AlternativesPanel({ drug }) {
  const [requestState, setRequestState] = useState({
    drug: null, data: null, error: '', status: 'idle',
  });
  const [elapsedState, setElapsedState] = useState({ drug: null, seconds: 0 });
  const [retryToken, setRetryToken] = useState(0);
  const controllerRef = useRef(null);
  const data = requestState.drug === drug ? requestState.data : null;
  const error = requestState.drug === drug ? requestState.error : '';
  const busy = Boolean(drug) && requestState.drug !== drug;
  const elapsedSeconds = elapsedState.drug === drug ? elapsedState.seconds : 0;
  const slow = elapsedSeconds >= 20;

  useEffect(() => {
    if (!busy) return undefined;

    const startedAt = Date.now();
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setElapsedState({ drug, seconds: elapsed });
    }, 1000);
    return () => clearInterval(timer);
  }, [busy, drug]);

  useEffect(() => {
    if (!drug) return;
    const controller = new AbortController();
    let timedOut = false;
    controllerRef.current = controller;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    fetch(`${API}/alternatives`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ drug_name: drug, top_k: 5 }),
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Alternatives lookup failed (${res.status})`);
        return await res.json();
      })
      .then((d) => {
        if (!controller.signal.aborted) {
          setRequestState({ drug, data: d, error: '', status: 'ready' });
        }
      })
      .catch((err) => {
        if (timedOut) {
          setRequestState({
            drug,
            data: null,
            error: 'The 5-minute wait timed out. The server may still finish and cache this scan; avoid immediately starting a duplicate.',
            status: 'timeout',
          });
        } else if (!controller.signal.aborted) {
          setRequestState({ drug, data: null, error: err.message, status: 'error' });
        }
      })
      .finally(() => {
        clearTimeout(timeout);
        if (controllerRef.current === controller) controllerRef.current = null;
      });

    return () => {
      clearTimeout(timeout);
      if (controllerRef.current === controller) controllerRef.current = null;
      controller.abort();
    };
  }, [drug, retryToken]);

  function stopWaiting() {
    const controller = controllerRef.current;
    if (!controller) return;
    controllerRef.current = null;
    setRequestState({
      drug,
      data: null,
      error: 'Waiting stopped in this tab. The server may continue the screen and cache its result; reopening the panel later can retrieve it.',
      status: 'cancelled',
    });
    controller.abort();
  }

  function retry() {
    setRequestState({ drug: null, data: null, error: '', status: 'idle' });
    setElapsedState({ drug: null, seconds: 0 });
    setRetryToken(value => value + 1);
  }

  return (
    <CyberCard glow="emerald" badge="Compatibility screen">
      <div className="p-5 sm:p-6 md:p-7">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-safe">
              <Leaf size={13} />
              Compound screening
            </div>
            <h3 className="mt-1 text-lg font-semibold text-ink">
              Alternative compound predictions for {drug}
            </h3>
          </div>
          <span className="self-start rounded-md border border-safe/30 bg-safe/10 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide text-safe sm:self-auto">
            Up to 1,500 candidates
          </span>
        </div>

        <p className="mb-5 max-w-2xl text-xs leading-relaxed text-ink-muted">
          The screen lists sampled compounds assigned a Positive or Non-significant label with {drug}. Each percentage is a model score.
        </p>

        {busy && (
          <div className="p-4 font-mono text-xs text-stone">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <FlaskConical size={20} className="mt-0.5 flex-shrink-0 text-accent" />
                <span aria-live="polite">
                  Scoring sampled compounds against {drug}…
                  {slow && ` ${elapsedSeconds}s elapsed.`}
                </span>
              </div>
              <button
                type="button"
                onClick={stopWaiting}
                className="flex-shrink-0 rounded border border-bg-border px-2 py-1 text-[11px] text-stone-light hover:border-accent/40 hover:text-ink"
              >
                Stop waiting
              </button>
            </div>
            {slow && (
              <>
                <p className="mt-2 text-stone-dark">
                  This is a full server-side sweep. Completion reports how many sampled compounds
                  produced valid feature rows. Stopping the wait only closes this browser request,
                  so the server may finish and cache the result.
                </p>
                <div className="mt-3 h-1 overflow-hidden rounded-full bg-bg-subtle">
                  <div className="loader-bar h-full w-2/5 rounded-full bg-accent" />
                </div>
              </>
            )}
          </div>
        )}

        {error && (
          <div className={`rounded-lg border p-4 font-mono text-xs ${
            requestState.status === 'cancelled' || requestState.status === 'timeout'
              ? 'border-brass/30 bg-brass/10 text-brass'
              : 'border-danger/20 bg-danger/10 text-danger'
          }`}>
            {error}
            {requestState.status === 'error' && (
              <button
                type="button"
                onClick={retry}
                className="ml-3 underline underline-offset-2"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {data && (
          <p role="status" className="mb-3 font-mono text-[11px] text-stone">
            {data.sampled.toLocaleString()} compound rows scored.
          </p>
        )}

        {data && data.alternatives?.length === 0 && (
          <div className="p-4 font-mono text-xs text-stone">
            No sampled compounds met the model filter for {drug}.
          </div>
        )}

        {data && data.alternatives?.length > 0 && (
          <div className="divide-y divide-white/5 border-y border-white/5">
            {data.alternatives.map((alt, i) => (
              <div
                key={`${alt.name}-${i}`}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
              >
                <div className="flex items-center gap-4">
                  <span className="w-6 font-mono text-stone">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="break-all font-medium text-ink">{alt.name}</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`rounded border px-2 py-0.5 font-mono text-[11px] tracking-wide ${CLASS_CHIP[alt.class] ?? CLASS_CHIP[2]}`}>
                    {alt.class_label || 'Non-significant'}
                  </span>
                  <code className="w-16 text-right font-mono text-xs text-stone-light">
                    {(alt.confidence * 100).toFixed(1)}%
                  </code>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex items-center gap-2 font-mono text-[11px] text-stone">
          <ShieldCheck size={12} className="text-safe" />
          <span>Research screening only. Consult a clinical pharmacologist before altering dietary regimens.</span>
        </div>
      </div>
    </CyberCard>
  );
}
